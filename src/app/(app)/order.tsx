import { useRef, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router } from 'expo-router';

import { AppButton } from '../../components/ui/AppButton';
import { AppCard } from '../../components/ui/AppCard';
import { AppTextInput } from '../../components/ui/AppTextInput';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { LoadingIndicator } from '../../components/ui/LoadingIndicator';
import { RetryableError } from '../../components/ui/RetryableError';
import { useConnectivity } from '../../connectivity/ConnectivityProvider';
import { useOrderDraft } from '../../orders/OrderProvider';
import { createOrder } from '../../services/api/orders';
import { ApiError } from '../../services/api/errors';
import { useTableSelection } from '../../tables/TableProvider';
import { CreateOrder, MenuItemTags } from '../../types/api';
import { colors } from '../../theme/colors';
import { textStyles, theme } from '../../theme/theme';

export default function OrderReviewScreen() {
  const { selectedTable, selectTable } = useTableSelection();
  const { state: connectivityState } = useConnectivity();
  const {
    items,
    specialRequest,
    notes,
    setSpecialRequest,
    setNotes,
    setQuantity,
    removeItem,
    updateItem,
    clearDraft,
  } = useOrderDraft();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [conflict, setConflict] = useState(false);
  const [success, setSuccess] = useState(false);
  const submissionInProgress = useRef(false);

  function parseDietaryTags(value: string): MenuItemTags | undefined {
    const tags = value
      .split(',')
      .map((tag) => tag.trim())
      .filter(Boolean);
    return tags.length ? { tags } : undefined;
  }

  async function submitOrder() {
    if (submissionInProgress.current) return;

    const errors: string[] = [];
    if (!selectedTable) errors.push('Select an available table before submitting.');
    if (items.length === 0) errors.push('Add at least one available menu item.');
    if (items.some((item) => !Number.isInteger(item.quantity) || item.quantity < 1)) {
      errors.push('Every quantity must be a positive whole number.');
    }
    setValidationErrors(errors);
    setError(null);
    setConflict(false);
    if (errors.length) return;

    const request: CreateOrder = {
      table: selectedTable!.id,
      items: items.map((entry) => {
        const dietaryRequirements = entry.dietaryRequirements;
        const itemSpecialRequest = entry.specialRequest?.trim();
        const itemNote = entry.note?.trim();
        return {
          menuItem: entry.menuItem.id,
          quantity: entry.quantity,
          ...(dietaryRequirements?.tags?.length || dietaryRequirements?.notes
            ? { dietaryRequirements }
            : {}),
          ...(itemSpecialRequest ? { specialRequest: itemSpecialRequest } : {}),
          ...(itemNote ? { note: itemNote } : {}),
        };
      }),
      ...(specialRequest.trim() ? { specialRequest: specialRequest.trim() } : {}),
      ...(notes.trim() ? { notes: notes.trim() } : {}),
    };

    submissionInProgress.current = true;
    setSubmitting(true);
    try {
      await createOrder(request);
      setSuccess(true);
    } catch (caught) {
      if (caught instanceof ApiError) {
        if (caught.kind === 'conflict') {
          setConflict(true);
          setError(caught.message || 'The table already has an active order.');
        } else if (caught.fields.length) {
          setError(caught.fields.map((field) =>
            `${field.field ? `${field.field}: ` : ''}${field.message}`).join('\n'));
        } else {
          setError(caught.message);
        }
      } else {
        setError(caught instanceof Error ? caught.message : 'Unable to create the order.');
      }
    } finally {
      submissionInProgress.current = false;
      setSubmitting(false);
    }
  }

  function resolveConflict() {
    selectTable(null);
    setConflict(false);
    setError(null);
    router.replace('/(app)/tables');
  }

  function finishSuccess() {
    clearDraft();
    selectTable(null);
    setSuccess(false);
    router.replace('/(app)/tables');
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={textStyles.headingLarge}>Review Order</Text>

      <AppCard style={styles.sectionCard}>
        <Text style={textStyles.subHeading}>Table</Text>
        {selectedTable ? (
          <Text style={textStyles.bodyLarge}>
            Table {selectedTable.tableCode} - {selectedTable.section}
          </Text>
        ) : (
          <Text style={styles.errorText}>No table selected.</Text>
        )}
        <AppButton
          label="Change table"
          variant="secondary"
          onPress={() => router.push('/(app)/tables')}
        />
      </AppCard>

      <AppCard style={styles.sectionCard}>
        <Text style={textStyles.subHeading}>Items</Text>
        {items.length === 0 ? (
          <Text style={styles.muted}>No menu items have been added.</Text>
        ) : (
          items.map((entry) => (
            <View key={entry.menuItem.id} style={styles.itemCard}>
              <View style={styles.itemHeader}>
                <Text style={textStyles.subHeading}>{entry.menuItem.name}</Text>
                <Text style={styles.quantityLabel}>Quantity {entry.quantity}</Text>
              </View>
              <View style={styles.quantityRow}>
                <AppButton
                  label={`Decrease ${entry.menuItem.name} quantity`}
                  variant="secondary"
                  disabled={entry.quantity <= 1}
                  onPress={() => setQuantity(entry.menuItem.id, entry.quantity - 1)}
                  style={styles.quantityButton}
                />
                <AppButton
                  label={`Increase ${entry.menuItem.name} quantity`}
                  variant="secondary"
                  onPress={() => setQuantity(entry.menuItem.id, entry.quantity + 1)}
                  style={styles.quantityButton}
                />
                <AppButton
                  label={`Remove ${entry.menuItem.name}`}
                  variant="secondary"
                  onPress={() => removeItem(entry.menuItem.id)}
                  style={styles.quantityButton}
                />
              </View>
              <AppTextInput
                label={`${entry.menuItem.name} dietary requirements`}
                value={(entry.dietaryRequirements?.tags ?? []).join(', ')}
                onChangeText={(value) =>
                  updateItem(entry.menuItem.id, {
                    dietaryRequirements: parseDietaryTags(value),
                  })}
                placeholder="e.g. vegetarian, gluten-free"
              />
              <AppTextInput
                label={`${entry.menuItem.name} special request`}
                value={entry.specialRequest ?? ''}
                onChangeText={(value) => updateItem(entry.menuItem.id, { specialRequest: value })}
                placeholder="Preparation request"
              />
              <AppTextInput
                label={`${entry.menuItem.name} note`}
                value={entry.note ?? ''}
                onChangeText={(value) => updateItem(entry.menuItem.id, { note: value })}
                placeholder="Internal or kitchen note"
              />
            </View>
          ))
        )}
        <AppButton
          label="Add menu items"
          variant="secondary"
          onPress={() => router.push('/(app)')}
        />
      </AppCard>

      <AppCard style={styles.sectionCard}>
        <Text style={textStyles.subHeading}>Order requests</Text>
        <AppTextInput
          label="Order special request"
          value={specialRequest}
          onChangeText={setSpecialRequest}
          placeholder="Optional special request"
        />
        <AppTextInput
          label="Order notes"
          value={notes}
          onChangeText={setNotes}
          placeholder="Optional order notes"
        />
      </AppCard>

      {validationErrors.map((message) => (
        <Text key={message} style={styles.errorText}>{message}</Text>
      ))}
      {error ? (
        <AppCard style={styles.errorCard}>
          <Text style={styles.errorText} accessibilityRole="alert">{error}</Text>
          {conflict ? (
            <AppButton
              label="Choose another table"
              variant="secondary"
              onPress={resolveConflict}
            />
          ) : null}
          {!conflict ? (
            <RetryableError
              message="The order could not be submitted."
              onRetry={() => void submitOrder()}
              disabled={submitting || connectivityState !== 'connected'}
            />
          ) : null}
        </AppCard>
      ) : null}
      {submitting ? <LoadingIndicator label="Submitting order..." /> : null}
      {connectivityState !== 'connected' ? (
        <Text style={styles.errorText}>Reconnect to submit this order.</Text>
      ) : null}

      <AppButton
        label={submitting ? 'Submitting...' : 'Submit order'}
        disabled={
          submitting
          || connectivityState !== 'connected'
          || !selectedTable
          || items.length === 0
        }
        onPress={() => void submitOrder()}
      />

      <ConfirmationDialog
        visible={success}
        title="Order created"
        message="The service acknowledged the new order."
        confirmLabel="Done"
        onConfirm={finishSuccess}
        onCancel={finishSuccess}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { gap: theme.spacing.md, padding: theme.spacing.xl },
  sectionCard: { gap: theme.spacing.md },
  muted: { color: colors.textMuted, fontFamily: theme.fonts.regular, fontSize: 16 },
  itemCard: {
    gap: theme.spacing.sm,
    borderTopColor: colors.beanLightGrey,
    borderTopWidth: 1,
    paddingTop: theme.spacing.md,
  },
  itemHeader: { gap: theme.spacing.xs },
  quantityLabel: { color: colors.textMuted, fontFamily: theme.fonts.bold, fontSize: 13 },
  quantityRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  quantityButton: { flexGrow: 1 },
  errorCard: { borderLeftColor: colors.danger, borderLeftWidth: 4 },
  errorText: { color: colors.danger, fontFamily: theme.fonts.bold, fontSize: 13 },
});
