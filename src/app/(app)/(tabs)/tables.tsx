import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { router } from 'expo-router';

import { AppButton } from '../../../components/ui/AppButton';
import { AppCard } from '../../../components/ui/AppCard';
import { EmptyState } from '../../../components/ui/EmptyState';
import { LoadingIndicator } from '../../../components/ui/LoadingIndicator';
import { RetryableError } from '../../../components/ui/RetryableError';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useConnectivity } from '../../../connectivity/ConnectivityProvider';
import { listTables } from '../../../services/api/tables';
import { useTableSelection } from '../../../tables/TableProvider';
import { Pagination, Table } from '../../../types/api';
import { colors } from '../../../theme/colors';
import { textStyles, theme } from '../../../theme/theme';

const EMPTY_PAGINATION: Pagination = { page: 1, limit: 50, total: 0, totalPages: 1 };
const TABLE_SECTION_ORDER: Record<string, number> = { M: 0, O: 1, B: 2 };
const TABLE_SECTIONS = ['Main', 'Outside', 'Balcony'] as const;
type TableSection = (typeof TABLE_SECTIONS)[number];

function compareTableCodes(left: string, right: string): number {
  const leftMatch = /^([a-z]+)(\d+)$/i.exec(left);
  const rightMatch = /^([a-z]+)(\d+)$/i.exec(right);
  if (!leftMatch || !rightMatch) return left.localeCompare(right, undefined, { numeric: true });

  const leftPrefix = leftMatch[1].toUpperCase();
  const rightPrefix = rightMatch[1].toUpperCase();
  const leftRank = TABLE_SECTION_ORDER[leftPrefix] ?? 3;
  const rightRank = TABLE_SECTION_ORDER[rightPrefix] ?? 3;
  if (leftRank !== rightRank) return leftRank - rightRank;
  if (leftRank === 3 && leftPrefix !== rightPrefix) return leftPrefix.localeCompare(rightPrefix);

  return Number(leftMatch[2]) - Number(rightMatch[2]);
}

export default function TablesScreen() {
  const { state: connectivityState } = useConnectivity();
  const { selectedTable, selectTable } = useTableSelection();
  const { width } = useWindowDimensions();
  const [tables, setTables] = useState<Table[]>([]);
  const [pagination, setPagination] = useState<Pagination>(EMPTY_PAGINATION);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [selectedSection, setSelectedSection] = useState<TableSection | null>(null);
  const loadingRequest = useRef<string | null>(null);

  const loadTables = useCallback(async (page: number, replace: boolean) => {
    const requestKey = `${page}:${replace}`;
    if (loadingRequest.current === requestKey) return;
    loadingRequest.current = requestKey;

    if (replace) setLoading(true);
    else setLoadingMore(true);
    setError(null);

    try {
      const collection = await listTables(page, 50);
      setTables((current) => replace ? collection.tables : [...current, ...collection.tables]);
      setPagination(collection.pagination);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load tables.');
    } finally {
      loadingRequest.current = null;
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  useEffect(() => {
    if (connectivityState !== 'connected') return;
    const timeout = setTimeout(() => {
      void loadTables(1, true);
    }, 0);
    return () => clearTimeout(timeout);
  }, [connectivityState, loadTables]);

  const visibleTables = useMemo(
    () => [...tables]
      .sort((left, right) => compareTableCodes(left.tableCode, right.tableCode))
      .filter((table) => (
        selectedSection === null || table.section.toLowerCase() === selectedSection.toLowerCase()
      )),
    [tables, selectedSection],
  );
  const numColumns = width >= 768 ? 5 : 1;

  function statusTone(table: Table): 'success' | 'warning' | 'danger' | 'neutral' {
    if (table.status === 'Available') return 'success';
    if (table.status === 'Reserved') return 'warning';
    if (table.status === 'Occupied') return 'danger';
    return 'neutral';
  }

  function isSelectable(table: Table) {
    return table.status === 'Available';
  }

  return (
    <View style={styles.container}>
      <FlatList
        style={styles.list}
        contentContainerStyle={styles.content}
        data={visibleTables}
        key={numColumns}
        keyExtractor={(item) => item.id}
        numColumns={numColumns}
        columnWrapperStyle={numColumns > 1 ? styles.columnWrapper : undefined}
        refreshing={loading}
        onRefresh={() => {
          if (connectivityState === 'connected') void loadTables(1, true);
        }}
        onEndReachedThreshold={0.5}
        onEndReached={() => {
          if (!loadingMore
            && connectivityState === 'connected'
            && pagination.page < pagination.totalPages
            && loadingRequest.current === null) {
            void loadTables(pagination.page + 1, false);
          }
        }}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={textStyles.headingLarge}>Tables</Text>
            <View style={styles.sectionFilters}>
              {TABLE_SECTIONS.map((section) => (
                <AppButton
                  key={section}
                  label={section}
                  variant={selectedSection === section ? 'primary' : 'secondary'}
                  onPress={() => setSelectedSection((current) => current === section ? null : section)}
                  style={styles.sectionFilter}
                />
              ))}
            </View>
            <AppCard style={styles.selectionCard}>
              <Text style={textStyles.subHeading}>Selected table</Text>
              {selectedTable ? (
                <Text style={textStyles.bodyLarge}>
                  Table {selectedTable.tableCode} - {selectedTable.section}
                </Text>
              ) : (
                <Text style={styles.muted}>No table selected</Text>
              )}
              <AppButton
                label="Clear selection"
                variant="secondary"
                disabled={!selectedTable}
                onPress={() => selectTable(null)}
              />
            </AppCard>
            {loading ? <LoadingIndicator label="Loading tables..." /> : null}
            {error ? (
              <RetryableError
                message={error}
                onRetry={() => void loadTables(1, true)}
                disabled={loading || connectivityState !== 'connected'}
              />
            ) : null}
            {connectivityState !== 'connected' ? (
              <Text style={styles.errorText}>Reconnect to retrieve live table availability.</Text>
            ) : null}
          </View>
        }
        ListEmptyComponent={
          !loading && connectivityState === 'connected'
            ? <EmptyState title="No tables found" message="There are no tables configured." />
            : undefined
        }
        ListFooterComponent={
          <View style={styles.footer}>
            {loadingMore ? <LoadingIndicator label="Loading more tables..." /> : null}
            {pagination.total > 0 ? (
              <Text style={styles.paginationText}>
                Showing {tables.length} of {pagination.total} tables
              </Text>
            ) : null}
          </View>
        }
        renderItem={({ item }) => {
          const selectable = isSelectable(item);
          const selected = selectedTable?.id === item.id;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Table ${item.tableCode}, ${item.section}, ${item.status}`}
              disabled={!selectable}
              onPress={() => selectTable(item)}
              style={({ pressed }) => [
                styles.tableCard,
                selected ? styles.selectedCard : null,
                !selectable ? styles.unavailableCard : null,
                pressed ? styles.pressed : null,
              ]}
            >
              <Text style={textStyles.subHeading}>Table {item.tableCode}</Text>
              <Text style={styles.sectionText}>{item.section}</Text>
              <Text style={textStyles.body}>Capacity: {item.capacity}</Text>
              <StatusBadge label={item.status} tone={statusTone(item)} />
              {!selectable ? (
                <Text style={styles.unavailableText}>Unavailable for selection</Text>
              ) : selected ? (
                <Text style={styles.selectedText}>Selected</Text>
              ) : null}
            </Pressable>
          );
        }}
      />
      {selectedTable ? (
        <View style={styles.floatingAction}>
          <AppButton
            label={`Continue with Table ${selectedTable.tableCode}`}
            onPress={() => router.push('/(app)/order')}
            style={styles.floatingButton}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  list: { flex: 1 },
  content: {
    padding: theme.spacing.xl,
    paddingBottom: 112,
    gap: theme.spacing.md,
  },
  header: { gap: theme.spacing.md },
  sectionFilters: { flexDirection: 'row', gap: theme.spacing.sm },
  sectionFilter: { flex: 1, paddingHorizontal: theme.spacing.sm },
  selectionCard: { gap: theme.spacing.sm },
  muted: { color: colors.textMuted, fontFamily: theme.fonts.regular, fontSize: 16 },
  columnWrapper: { gap: theme.spacing.md },
  tableCard: {
    flex: 1,
    minHeight: 180,
    gap: theme.spacing.sm,
    backgroundColor: colors.white,
    borderColor: colors.beanLightGrey,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    padding: theme.spacing.lg,
    marginBottom: theme.spacing.md,
  },
  selectedCard: { borderColor: colors.beanLightBlue, borderWidth: 3 },
  unavailableCard: { opacity: 0.62 },
  pressed: { opacity: 0.8 },
  sectionText: { color: colors.textMuted, fontFamily: theme.fonts.bold, fontSize: 13 },
  selectedText: { color: colors.beanMidBlue, fontFamily: theme.fonts.bold, fontSize: 13 },
  unavailableText: { color: colors.danger, fontFamily: theme.fonts.bold, fontSize: 13 },
  errorText: { color: colors.danger, fontFamily: theme.fonts.bold, fontSize: 13 },
  paginationText: { color: colors.textMuted, textAlign: 'center', fontSize: 13 },
  footer: { gap: theme.spacing.md },
  floatingAction: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: theme.spacing.md,
    alignItems: 'center',
  },
  floatingButton: {
    width: '75%',
    maxWidth: 360,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 6,
  },
});
