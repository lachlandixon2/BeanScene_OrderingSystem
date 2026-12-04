import { useCallback, useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useFocusEffect, useLocalSearchParams } from 'expo-router';

import { useAuth } from '../../../auth/AuthProvider';
import { AppButton } from '../../../components/ui/AppButton';
import { AppCard } from '../../../components/ui/AppCard';
import { AppTextInput } from '../../../components/ui/AppTextInput';
import { ConfirmationDialog } from '../../../components/ui/ConfirmationDialog';
import { LoadingIndicator } from '../../../components/ui/LoadingIndicator';
import { RetryableError } from '../../../components/ui/RetryableError';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useConnectivity } from '../../../connectivity/ConnectivityProvider';
import { ApiError } from '../../../services/api/errors';
import {
  cancelOrder,
  getOrder,
  updateOrder,
  updateOrderStatus,
} from '../../../services/api/orders';
import {
  Order,
  OrderItemInput,
  OrderStatus,
  OrderUpdate,
} from '../../../types/api';
import { colors } from '../../../theme/colors';
import { textStyles, theme } from '../../../theme/theme';

type EditableOrderItem = {
  menuItem: string;
  quantity: string;
  dietaryTags: string;
  dietaryNotes: string;
  specialRequest: string;
  note: string;
};

const NEXT_STATUS: Partial<Record<OrderStatus, OrderStatus>> = {
  Placed: 'Preparing',
  Preparing: 'Ready',
  Ready: 'Completed',
};
const FINAL_STATUSES: OrderStatus[] = ['Completed', 'Cancelled'];

function statusTone(status: OrderStatus): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'Ready' || status === 'Completed') return 'success';
  if (status === 'Preparing') return 'warning';
  if (status === 'Cancelled') return 'danger';
  return 'neutral';
}

function formatDate(value: string | undefined): string {
  if (!value) return 'Not supplied';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

function toEditableItems(order: Order): EditableOrderItem[] {
  return order.items.map((item) => ({
    menuItem: item.menuItem,
    quantity: String(item.quantity),
    dietaryTags: item.dietaryRequirements?.tags?.join(', ') ?? '',
    dietaryNotes: item.dietaryRequirements?.notes ?? '',
    specialRequest: item.specialRequest ?? '',
    note: item.note ?? '',
  }));
}

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { staff } = useAuth();
  const { state: connectivityState } = useConnectivity();
  const { width } = useWindowDimensions();
  const [order, setOrder] = useState<Order | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editTable, setEditTable] = useState('');
  const [editSpecialRequest, setEditSpecialRequest] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editItems, setEditItems] = useState<EditableOrderItem[]>([]);
  const [cancelVisible, setCancelVisible] = useState(false);
  const requestId = useRef(0);

  const loadOrder = useCallback(async () => {
    if (!id || connectivityState !== 'connected') return;
    const request = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const result = await getOrder(id);
      if (request === requestId.current) setOrder(result);
    } catch (caught) {
      if (request !== requestId.current) return;
      setError(caught instanceof Error ? caught.message : 'Unable to load this order.');
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, [id, connectivityState]);

  useFocusEffect(useCallback(() => {
    void loadOrder();
    return () => {
      requestId.current += 1;
    };
  }, [loadOrder]));

  function beginEditing() {
    if (!order) return;
    setEditTable(order.table);
    setEditSpecialRequest(order.specialRequest ?? '');
    setEditNotes(order.notes ?? '');
    setEditItems(toEditableItems(order));
    setEditing(true);
    setError(null);
  }

  function updateEditableItem(index: number, patch: Partial<EditableOrderItem>) {
    setEditItems((current) => current.map((item, itemIndex) =>
      itemIndex === index ? { ...item, ...patch } : item));
  }

  function buildItemPayload(): OrderItemInput[] | null {
    const normalized: OrderItemInput[] = [];
    for (const [index, item] of editItems.entries()) {
      const quantity = Number(item.quantity);
      if (!item.menuItem.trim() || !Number.isInteger(quantity) || quantity < 1) {
        setError(`Item ${index + 1} needs a menu item ID and a positive whole-number quantity.`);
        return null;
      }
      const tags = item.dietaryTags.split(',').map((tag) => tag.trim()).filter(Boolean);
      const dietaryNotes = item.dietaryNotes.trim();
      const specialRequest = item.specialRequest.trim();
      const note = item.note.trim();
      normalized.push({
        menuItem: item.menuItem.trim(),
        quantity,
        ...(tags.length || dietaryNotes
          ? { dietaryRequirements: { ...(tags.length ? { tags } : {}), ...(dietaryNotes ? { notes: dietaryNotes } : {}) } }
          : {}),
        ...(specialRequest ? { specialRequest } : {}),
        ...(note ? { note } : {}),
      });
    }
    if (normalized.length === 0) {
      setError('An order must contain at least one item.');
      return null;
    }
    return normalized;
  }

  async function saveEdits() {
    if (!order || !editTable.trim()) {
      setError('Enter a table ID before saving.');
      return;
    }
    const items = buildItemPayload();
    if (!items) return;
    const request: OrderUpdate = {
      table: editTable.trim(),
      items,
      specialRequest: editSpecialRequest.trim(),
      notes: editNotes.trim(),
    };
    setSaving(true);
    setError(null);
    try {
      const updated = await updateOrder(order.id, request);
      setOrder(updated);
      setEditing(false);
    } catch (caught) {
      showActionError(caught, 'Unable to update this order.');
    } finally {
      setSaving(false);
    }
  }

  function showActionError(caught: unknown, fallback: string) {
    if (caught instanceof ApiError) {
      const fieldMessages = caught.fields.map((field) =>
        `${field.field ? `${field.field}: ` : ''}${field.message}`);
      setError([caught.message, ...fieldMessages].filter(Boolean).join('\n'));
      return;
    }
    setError(caught instanceof Error ? caught.message : fallback);
  }

  async function advanceStatus() {
    if (!order) return;
    const nextStatus = NEXT_STATUS[order.status];
    if (!nextStatus) return;
    setSaving(true);
    setError(null);
    try {
      setOrder(await updateOrderStatus(order.id, { status: nextStatus }));
    } catch (caught) {
      showActionError(caught, 'Unable to update the order status.');
    } finally {
      setSaving(false);
    }
  }

  async function confirmCancellation() {
    if (!order) return;
    setCancelVisible(false);
    setSaving(true);
    setError(null);
    try {
      setOrder(await cancelOrder(order.id));
    } catch (caught) {
      showActionError(caught, 'Unable to cancel this order.');
    } finally {
      setSaving(false);
    }
  }

  const canAct = !!order && !!staff
    && (staff.role === 'manager' || order.createdBy === staff.id);
  const isActive = !!order && !FINAL_STATUSES.includes(order.status);
  const nextStatus = order ? NEXT_STATUS[order.status] : undefined;
  const columns = width >= 900 ? 2 : 1;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={textStyles.headingLarge}>Order details</Text>
      {loading && !order ? <LoadingIndicator label="Loading order..." /> : null}
      {error ? (
        <RetryableError
          message={error}
          onRetry={() => void loadOrder()}
          disabled={loading || saving || connectivityState !== 'connected'}
        />
      ) : null}
      {connectivityState !== 'connected' ? (
        <Text style={styles.errorText}>Order details and actions are unavailable while offline.</Text>
      ) : null}
      <AppButton
        label="Refresh order"
        variant="secondary"
        disabled={loading || connectivityState !== 'connected'}
        onPress={() => void loadOrder()}
      />
      {order ? (
        <>
          <View style={[styles.detailsGrid, columns > 1 ? styles.twoColumns : null]}>
            <AppCard style={styles.detailCard}>
              <View style={styles.statusHeading}>
                <Text style={textStyles.subHeading}>Status</Text>
                <StatusBadge label={order.status} tone={statusTone(order.status)} />
              </View>
              <Text style={textStyles.body}>Order ID: {order.id}</Text>
              <Text style={textStyles.body}>Table ID: {order.table}</Text>
              <Text style={textStyles.body}>Created by ID: {order.createdBy}</Text>
              <Text style={textStyles.body}>Created: {formatDate(order.createdAt)}</Text>
              <Text style={textStyles.body}>Updated: {formatDate(order.updatedAt)}</Text>
              {order.completedAt ? (
                <Text style={textStyles.body}>Completed: {formatDate(order.completedAt)}</Text>
              ) : null}
            </AppCard>

            <AppCard style={styles.detailCard}>
              <Text style={textStyles.subHeading}>Order requests</Text>
              <Text style={textStyles.body}>Special request: {order.specialRequest || 'None'}</Text>
              <Text style={textStyles.body}>Notes: {order.notes || 'None'}</Text>
            </AppCard>
          </View>

          <AppCard style={styles.detailCard}>
            <Text style={textStyles.subHeading}>Items</Text>
            {order.items.map((item, index) => (
              <View key={`${item.menuItem}-${index}`} style={styles.itemCard}>
                <Text style={textStyles.subHeading}>Menu item ID: {item.menuItem}</Text>
                <Text style={textStyles.body}>Quantity: {item.quantity}</Text>
                <Text style={textStyles.body}>Unit price: ${item.unitPrice.toFixed(2)}</Text>
                <Text style={textStyles.body}>Subtotal: ${item.subtotal.toFixed(2)}</Text>
                {item.dietaryRequirements?.tags?.length ? (
                  <Text style={textStyles.body}>Dietary: {item.dietaryRequirements.tags.join(', ')}</Text>
                ) : null}
                {item.dietaryRequirements?.notes ? (
                  <Text style={textStyles.body}>Dietary notes: {item.dietaryRequirements.notes}</Text>
                ) : null}
                <Text style={textStyles.body}>Special request: {item.specialRequest || 'None'}</Text>
                <Text style={textStyles.body}>Note: {item.note || 'None'}</Text>
              </View>
            ))}
          </AppCard>

          {editing ? (
            <AppCard style={styles.detailCard}>
              <Text style={textStyles.subHeading}>Edit active order</Text>
              <AppTextInput label="Table ID" value={editTable} onChangeText={setEditTable} autoCapitalize="none" />
              {editItems.map((item, index) => (
                <View key={`edit-${index}`} style={styles.editItem}>
                  <Text style={textStyles.subHeading}>Item {index + 1}</Text>
                  <AppTextInput
                    label="Menu item ID"
                    value={item.menuItem}
                    onChangeText={(value) => updateEditableItem(index, { menuItem: value })}
                    autoCapitalize="none"
                  />
                  <AppTextInput
                    label="Quantity"
                    value={item.quantity}
                    onChangeText={(value) => updateEditableItem(index, { quantity: value })}
                    keyboardType="number-pad"
                  />
                  <AppTextInput
                    label="Dietary tags (comma-separated)"
                    value={item.dietaryTags}
                    onChangeText={(value) => updateEditableItem(index, { dietaryTags: value })}
                  />
                  <AppTextInput
                    label="Dietary notes"
                    value={item.dietaryNotes}
                    onChangeText={(value) => updateEditableItem(index, { dietaryNotes: value })}
                  />
                  <AppTextInput
                    label="Item special request"
                    value={item.specialRequest}
                    onChangeText={(value) => updateEditableItem(index, { specialRequest: value })}
                  />
                  <AppTextInput
                    label="Item note"
                    value={item.note}
                    onChangeText={(value) => updateEditableItem(index, { note: value })}
                  />
                  <AppButton
                    label={`Remove item ${index + 1}`}
                    variant="secondary"
                    onPress={() => setEditItems((current) => current.filter((_, itemIndex) => itemIndex !== index))}
                  />
                </View>
              ))}
              <AppButton
                label="Add item"
                variant="secondary"
                onPress={() => setEditItems((current) => [
                  ...current,
                  { menuItem: '', quantity: '1', dietaryTags: '', dietaryNotes: '', specialRequest: '', note: '' },
                ])}
              />
              <AppTextInput
                label="Order special request"
                value={editSpecialRequest}
                onChangeText={setEditSpecialRequest}
                multiline
              />
              <AppTextInput label="Order notes" value={editNotes} onChangeText={setEditNotes} multiline />
              <View style={styles.actionRow}>
                <AppButton
                  label={saving ? 'Saving...' : 'Save changes'}
                  disabled={saving || connectivityState !== 'connected'}
                  onPress={() => void saveEdits()}
                  style={styles.actionButton}
                />
                <AppButton
                  label="Discard edits"
                  variant="secondary"
                  disabled={saving}
                  onPress={() => {
                    setEditing(false);
                    setError(null);
                  }}
                  style={styles.actionButton}
                />
              </View>
            </AppCard>
          ) : null}

          {canAct && isActive && !editing ? (
            <AppCard style={styles.actionsCard}>
              <Text style={textStyles.subHeading}>Order actions</Text>
              <View style={styles.actionRow}>
                {nextStatus ? (
                  <AppButton
                    label={`Mark as ${nextStatus}`}
                    disabled={saving || connectivityState !== 'connected'}
                    onPress={() => void advanceStatus()}
                    style={styles.actionButton}
                  />
                ) : null}
                <AppButton
                  label="Edit order"
                  variant="secondary"
                  disabled={saving || connectivityState !== 'connected'}
                  onPress={beginEditing}
                  style={styles.actionButton}
                />
                <AppButton
                  label="Cancel order"
                  variant="secondary"
                  disabled={saving || connectivityState !== 'connected'}
                  onPress={() => setCancelVisible(true)}
                  style={styles.actionButton}
                />
              </View>
            </AppCard>
          ) : null}
          {!canAct ? (
            <Text style={styles.muted}>Actions are available only to the order creator or a manager.</Text>
          ) : null}
        </>
      ) : null}
      <ConfirmationDialog
        visible={cancelVisible}
        title="Cancel order"
        message="Cancel this order? This action may not be reversible."
        confirmLabel="Cancel order"
        onConfirm={() => void confirmCancellation()}
        onCancel={() => setCancelVisible(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { padding: theme.spacing.xl, gap: theme.spacing.md },
  detailsGrid: { gap: theme.spacing.md },
  twoColumns: { flexDirection: 'row', alignItems: 'stretch' },
  detailCard: { flex: 1, gap: theme.spacing.md },
  statusHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: theme.spacing.sm },
  itemCard: { gap: theme.spacing.xs, borderTopColor: colors.beanLightGrey, borderTopWidth: 1, paddingTop: theme.spacing.md },
  editItem: { gap: theme.spacing.sm, borderTopColor: colors.beanLightGrey, borderTopWidth: 1, paddingTop: theme.spacing.md },
  actionsCard: { gap: theme.spacing.md },
  actionRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  actionButton: { flexGrow: 1, minWidth: 180 },
  errorCard: { borderLeftColor: colors.danger, borderLeftWidth: 4 },
  errorText: { color: colors.danger, fontFamily: theme.fonts.bold, fontSize: 13 },
  muted: { color: colors.textMuted, fontFamily: theme.fonts.regular, fontSize: 14 },
});
