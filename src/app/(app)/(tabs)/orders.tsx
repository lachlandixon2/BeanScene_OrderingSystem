import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { router, useFocusEffect } from 'expo-router';

import { useAuth } from '../../../auth/AuthProvider';
import { AppButton } from '../../../components/ui/AppButton';
import { AppCard } from '../../../components/ui/AppCard';
import { AppTextInput } from '../../../components/ui/AppTextInput';
import { EmptyState } from '../../../components/ui/EmptyState';
import { LoadingIndicator } from '../../../components/ui/LoadingIndicator';
import { RetryableError } from '../../../components/ui/RetryableError';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useConnectivity } from '../../../connectivity/ConnectivityProvider';
import { listOrders } from '../../../services/api/orders';
import { Order, OrderStatus, Pagination } from '../../../types/api';
import { colors } from '../../../theme/colors';
import { textStyles, theme } from '../../../theme/theme';

const ORDER_STATUSES: OrderStatus[] = ['Placed', 'Preparing', 'Ready', 'Completed', 'Cancelled'];
const PAGE_LIMITS = [20, 50];
const EMPTY_PAGINATION: Pagination = { page: 1, limit: 50, total: 0, totalPages: 1 };

function statusTone(status: OrderStatus): 'success' | 'warning' | 'danger' | 'neutral' {
  if (status === 'Ready' || status === 'Completed') return 'success';
  if (status === 'Preparing') return 'warning';
  if (status === 'Cancelled') return 'danger';
  return 'neutral';
}

export default function OrdersScreen() {
  const { staff } = useAuth();
  const { state: connectivityState } = useConnectivity();
  const [orders, setOrders] = useState<Order[]>([]);
  const [pagination, setPagination] = useState<Pagination>(EMPTY_PAGINATION);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(50);
  const [status, setStatus] = useState<OrderStatus | null>(null);
  const [table, setTable] = useState('');
  const [createdBy, setCreatedBy] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestId = useRef(0);
  const initialFilterLoad = useRef(true);

  const loadOrders = useCallback(async (targetPage: number) => {
    if (connectivityState !== 'connected' || !staff) return;
    const request = ++requestId.current;
    setLoading(true);
    setError(null);
    try {
      const collection = await listOrders({
        page: targetPage,
        limit,
        status: status ?? undefined,
        table: table.trim() || undefined,
        createdBy: staff.role === 'manager' ? createdBy.trim() || undefined : staff.id,
      });
      if (request !== requestId.current) return;
      setOrders(collection.orders);
      setPagination(collection.pagination);
      setPage(collection.pagination.page);
    } catch (caught) {
      if (request !== requestId.current) return;
      setError(caught instanceof Error ? caught.message : 'Unable to load orders.');
    } finally {
      if (request === requestId.current) setLoading(false);
    }
  }, [connectivityState, staff, limit, status, table, createdBy]);

  const loadOrdersRef = useRef(loadOrders);
  const pageRef = useRef(page);

  useEffect(() => {
    loadOrdersRef.current = loadOrders;
    pageRef.current = page;
  }, [loadOrders, page]);

  useFocusEffect(useCallback(() => {
    void loadOrdersRef.current(pageRef.current);
    return () => {
      requestId.current += 1;
    };
  }, []));

  useEffect(() => {
    if (initialFilterLoad.current) {
      initialFilterLoad.current = false;
      return;
    }
    setPage(1);
    const timeout = setTimeout(() => void loadOrders(1), 300);
    return () => clearTimeout(timeout);
  }, [loadOrders]);

  function changeLimit() {
    const currentIndex = PAGE_LIMITS.indexOf(limit);
    setLimit(PAGE_LIMITS[(currentIndex + 1) % PAGE_LIMITS.length]);
  }

  function changeStatus() {
    const currentIndex = status === null ? -1 : ORDER_STATUSES.indexOf(status);
    setStatus(ORDER_STATUSES[(currentIndex + 1) % ORDER_STATUSES.length] ?? null);
    if (currentIndex === ORDER_STATUSES.length - 1) setStatus(null);
  }

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={orders}
      keyExtractor={(item) => item.id}
      refreshing={loading}
      onRefresh={() => void loadOrders(page)}
      ListHeaderComponent={
        <View style={styles.header}>
          <Text style={textStyles.headingLarge}>Orders</Text>
          <View style={styles.filters}>
            <AppButton
              label={`Status: ${status ?? 'All'}`}
              variant="secondary"
              onPress={changeStatus}
              style={styles.filterButton}
            />
            <AppButton
              label={`Page size: ${limit}`}
              variant="secondary"
              onPress={changeLimit}
              style={styles.filterButton}
            />
            <AppTextInput
              label="Filter by table ID"
              value={table}
              onChangeText={setTable}
              autoCapitalize="none"
            />
            {staff?.role === 'manager' ? (
              <AppTextInput
                label="Filter by creator ID"
                value={createdBy}
                onChangeText={setCreatedBy}
                autoCapitalize="none"
              />
            ) : null}
          </View>
          {loading ? <LoadingIndicator label="Loading orders..." /> : null}
          {error ? (
            <RetryableError
              message={error}
              onRetry={() => void loadOrders(page)}
              disabled={loading || connectivityState !== 'connected'}
            />
          ) : null}
          {connectivityState !== 'connected' ? (
            <Text style={styles.errorText}>Connect to the service to view live orders.</Text>
          ) : null}
        </View>
      }
      ListEmptyComponent={
        !loading && connectivityState === 'connected'
          ? <EmptyState title="No orders found" message="Try changing the filters or refresh the list." />
          : undefined
      }
      ListFooterComponent={
        <View style={styles.footer}>
          <Text style={styles.paginationText}>
            Page {pagination.page} of {Math.max(pagination.totalPages, 1)} · {pagination.total} orders
          </Text>
          <View style={styles.paginationActions}>
            <AppButton
              label="Previous page"
              variant="secondary"
              disabled={loading || page <= 1}
              onPress={() => void loadOrders(page - 1)}
              style={styles.pageButton}
            />
            <AppButton
              label="Next page"
              variant="secondary"
              disabled={loading || page >= pagination.totalPages}
              onPress={() => void loadOrders(page + 1)}
              style={styles.pageButton}
            />
          </View>
        </View>
      }
      renderItem={({ item }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`View order ${item.id}, ${item.status}`}
          onPress={() => router.push({ pathname: '/(app)/orders/[id]', params: { id: item.id } })}
        >
          <AppCard style={styles.orderCard}>
            <View style={styles.orderHeading}>
              <Text style={textStyles.subHeading}>Order {item.id}</Text>
              <StatusBadge label={item.status} tone={statusTone(item.status)} />
            </View>
            <Text style={textStyles.body}>Table ID: {item.table}</Text>
            <Text style={textStyles.body}>Created: {new Date(item.createdAt).toLocaleString()}</Text>
            <Text style={styles.itemSummary}>
              {item.items.reduce((total, entry) => total + entry.quantity, 0)} items ·{' '}
              {item.items.length} menu lines
            </Text>
          </AppCard>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { padding: theme.spacing.xl, gap: theme.spacing.md },
  header: { gap: theme.spacing.md },
  filters: { gap: theme.spacing.sm },
  filterButton: { flexGrow: 1 },
  orderCard: { gap: theme.spacing.sm, marginBottom: theme.spacing.md },
  orderHeading: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: theme.spacing.sm },
  itemSummary: { color: colors.textMuted, fontFamily: theme.fonts.bold, fontSize: 13 },
  errorText: { color: colors.danger, fontFamily: theme.fonts.bold, fontSize: 13 },
  footer: { gap: theme.spacing.md, paddingTop: theme.spacing.sm },
  paginationText: { color: colors.textMuted, textAlign: 'center', fontSize: 13 },
  paginationActions: { flexDirection: 'row', gap: theme.spacing.sm },
  pageButton: { flex: 1 },
});
