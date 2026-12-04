import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { useAuth } from '../../../auth/AuthProvider';
import { AppButton } from '../../../components/ui/AppButton';
import { AppCard } from '../../../components/ui/AppCard';
import { AppTextInput } from '../../../components/ui/AppTextInput';
import { EmptyState } from '../../../components/ui/EmptyState';
import { LoadingIndicator } from '../../../components/ui/LoadingIndicator';
import { RetryableError } from '../../../components/ui/RetryableError';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useConnectivity } from '../../../connectivity/ConnectivityProvider';
import { useMenu } from '../../../menu/MenuProvider';
import { listCategories } from '../../../services/api/categories';
import { listMenuItems } from '../../../services/api/menu';
import { Category, MenuItem, Pagination } from '../../../types/api';
import { colors } from '../../../theme/colors';
import { textStyles, theme } from '../../../theme/theme';
import { MenuPhoto } from '../../../components/menu/MenuPhoto';

type AvailabilityFilter = 'all' | 'available' | 'unavailable';
type SortBy = 'name' | 'price' | 'category';
type SortOrder = 'asc' | 'desc';

const EMPTY_PAGINATION: Pagination = { page: 1, limit: 50, total: 0, totalPages: 1 };

export default function StaffScreen() {
  const { staff, logout } = useAuth();
  const { snapshot, retrievalError, revalidate } = useMenu();
  const { state: connectivityState } = useConnectivity();
  const { width } = useWindowDimensions();

  const [categories, setCategories] = useState<Category[]>(snapshot?.categories ?? []);
  const [items, setItems] = useState<MenuItem[]>(snapshot?.menuItems ?? []);
  const [pagination, setPagination] = useState<Pagination>(EMPTY_PAGINATION);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [dietary, setDietary] = useState('');
  const [allergen, setAllergen] = useState('');
  const [availability, setAvailability] = useState<AvailabilityFilter>('all');
  const [sortBy, setSortBy] = useState<SortBy>('name');
  const [sortOrder, setSortOrder] = useState<SortOrder>('asc');
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loggingOut, setLoggingOut] = useState(false);
  const loadingRequest = useRef<string | null>(null);
  const logoutInProgress = useRef(false);

  const filteredSnapshotItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    const dietaryQuery = dietary.trim().toLowerCase();
    const allergenQuery = allergen.trim().toLowerCase();
    return (snapshot?.menuItems ?? [])
      .filter((item) => !category || item.category === category)
      .filter((item) => availability === 'all'
        || (availability === 'available' ? item.availability : !item.availability))
      .filter((item) => !query
        || item.name.toLowerCase().includes(query)
        || item.description?.toLowerCase().includes(query))
      .filter((item) => !dietaryQuery
        || item.dietaryRequirements.tags?.some((tag) => tag.toLowerCase().includes(dietaryQuery)))
      .filter((item) => !allergenQuery
        || item.allergens.tags?.some((tag) => tag.toLowerCase().includes(allergenQuery)))
      .sort((left, right) => {
        const result = sortBy === 'price'
          ? left.price - right.price
          : sortBy === 'category'
            ? left.category.localeCompare(right.category)
            : left.name.localeCompare(right.name);
        return sortOrder === 'asc' ? result : -result;
      });
  }, [snapshot, search, category, dietary, allergen, availability, sortBy, sortOrder]);

  useEffect(() => {
    if (connectivityState !== 'connected') return;

    void (async () => {
      try {
        const collection = await listCategories(1, 50);
        setCategories(collection.categories);
      } catch {
        // The menu snapshot continues to provide category browsing offline.
      }
    })();
  }, [connectivityState]);

  const loadMenuPage = useCallback(async (page: number, replace: boolean) => {
    const requestKey = `${page}:${search}:${category}:${dietary}:${allergen}:${availability}:${sortBy}:${sortOrder}`;
    if (loadingRequest.current === requestKey) return;
    loadingRequest.current = requestKey;

    if (replace) setLoading(true);
    else setLoadingMore(true);
    setError(null);

    try {
      const collection = await listMenuItems({
        page,
        limit: 50,
        search: search.trim() || undefined,
        category: category || undefined,
        dietary: dietary.trim() || undefined,
        allergen: allergen.trim() || undefined,
        availability: availability === 'all' ? undefined : availability === 'available',
        sortBy,
        sortOrder,
      });
      setItems((current) => replace ? collection.menuItems : [...current, ...collection.menuItems]);
      setPagination(collection.pagination);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load menu items.');
      if (replace) setItems(filteredSnapshotItems);
    } finally {
      loadingRequest.current = null;
      setLoading(false);
      setLoadingMore(false);
    }
  }, [search, category, dietary, allergen, availability, sortBy, sortOrder, filteredSnapshotItems]);

  useEffect(() => {
    if (connectivityState !== 'connected') return;
    const timeout = setTimeout(() => {
      void loadMenuPage(1, true);
    }, 300);
    return () => clearTimeout(timeout);
  }, [connectivityState, loadMenuPage]);

  function cycleAvailability() {
    setAvailability((current) =>
      current === 'all' ? 'available' : current === 'available' ? 'unavailable' : 'all');
  }

  function cycleSort() {
    setSortBy((current) => current === 'name' ? 'price' : current === 'price' ? 'category' : 'name');
  }

  function cycleSortOrder() {
    setSortOrder((current) => current === 'asc' ? 'desc' : 'asc');
  }

  const dataLabel = connectivityState === 'connected'
    ? 'Live menu'
    : snapshot
      ? 'Cached menu'
      : 'No cached menu';

  const numColumns = width >= 768 ? 2 : 1;
  const displayItems = connectivityState === 'connected' ? items : filteredSnapshotItems;
  const displayCategories = connectivityState === 'connected'
    ? categories
    : snapshot?.categories ?? categories;

  return (
    <FlatList
      style={styles.container}
      contentContainerStyle={styles.content}
      data={displayItems}
      key={numColumns}
      keyExtractor={(item) => item.id}
      numColumns={numColumns}
      columnWrapperStyle={numColumns > 1 ? styles.columnWrapper : undefined}
      refreshing={loading}
      onRefresh={() => {
        void revalidate();
        if (connectivityState === 'connected') void loadMenuPage(1, true);
      }}
      onEndReachedThreshold={0.5}
      onEndReached={() => {
        if (!loadingMore
          && connectivityState === 'connected'
          && pagination.page < pagination.totalPages
          && loadingRequest.current === null) {
          void loadMenuPage(pagination.page + 1, false);
        }
      }}
      ListHeaderComponent={
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <Text style={textStyles.headingLarge}>Menu</Text>
            <Text style={styles.dataLabel}>{dataLabel}</Text>
          </View>
          {snapshot || connectivityState === 'connected' ? (
            <View style={styles.filters}>
              <AppTextInput
                label="Search menu"
                value={search}
                onChangeText={setSearch}
                placeholder="Name or description"
                returnKeyType="search"
              />
              <View style={styles.filterRow}>
                <View style={styles.categoryFilters}>
                  <AppButton
                    label={category ? displayCategories.find((entry) => entry.id === category)?.name ?? 'Category' : 'All Categories'}
                    onPress={() => {
                      const currentIndex = displayCategories.findIndex((entry) => entry.id === category);
                      setCategory(currentIndex < 0
                        ? displayCategories[0]?.id ?? ''
                        : displayCategories[currentIndex + 1]?.id ?? '');
                    }}
                    variant="secondary"
                  />
                </View>
                <AppButton
                  label={availability === 'all'
                    ? 'All Availability'
                    : availability === 'available' ? 'Available' : 'Unavailable'}
                  onPress={cycleAvailability}
                  variant="secondary"
                  style={styles.filterButton}
                />
                <AppButton
                  label={`Sort: ${sortBy}`}
                  onPress={cycleSort}
                  variant="secondary"
                  style={styles.filterButton}
                />
                <AppButton
                  label={sortOrder === 'asc' ? 'Ascending' : 'Descending'}
                  onPress={cycleSortOrder}
                  variant="secondary"
                  style={styles.filterButton}
                />
              </View>
              <View style={styles.filterRow}>
                <AppTextInput
                  label="Dietary tag"
                  value={dietary}
                  onChangeText={setDietary}
                  placeholder="Tag name"
                  style={styles.textFilter}
                />
                <AppTextInput
                  label="Allergen tag"
                  value={allergen}
                  onChangeText={setAllergen}
                  placeholder="Tag name"
                  style={styles.textFilter}
                />
              </View>
            </View>
          ) : null}
          {loading ? <LoadingIndicator label="Loading menu..." /> : null}
          {error ? (
            <RetryableError
              message={error}
              onRetry={() => void loadMenuPage(1, true)}
              disabled={loading || connectivityState !== 'connected'}
            />
          ) : null}
          {retrievalError ? <Text style={styles.errorText}>{retrievalError}</Text> : null}
          {!snapshot && connectivityState === 'disconnected' ? (
            <EmptyState
              title="No cached menu"
              message="Connect to the network to retrieve the menu for the first time."
            />
          ) : null}
        </View>
      }
      ListEmptyComponent={
        !loading && (snapshot || connectivityState === 'connected')
          ? <EmptyState title="No menu items found" message="Try changing the search or filters." />
          : undefined
      }
      ListFooterComponent={
        <View style={styles.footer}>
          {loadingMore ? <LoadingIndicator label="Loading more menu items..." /> : null}
          {connectivityState === 'connected' && pagination.total > 0 ? (
            <Text style={styles.paginationText}>
              Showing {displayItems.length} of {pagination.total} menu items
            </Text>
          ) : null}
          <AppCard style={styles.welcomeCard}>
            <Text style={textStyles.subHeading}>Welcome, {staff?.name}</Text>
            <Text style={textStyles.bodyLarge}>
              {staff?.role === 'manager' ? 'Manager and staff access' : 'Staff access'}
            </Text>
            <AppButton
              label={loggingOut ? 'Logging out...' : 'Log out'}
              variant="secondary"
              busy={loggingOut}
              onPress={() => {
                if (logoutInProgress.current) return;
                logoutInProgress.current = true;
                setLoggingOut(true);
                void logout().finally(() => {
                  logoutInProgress.current = false;
                  setLoggingOut(false);
                });
              }}
            />
          </AppCard>
        </View>
      }
      renderItem={({ item }) => {
        const categoryName = displayCategories.find((entry) => entry.id === item.category)?.name;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`View ${item.name} details`}
            onPress={() => router.push({ pathname: '/(app)/menu/[id]', params: { id: item.id } })}
            style={({ pressed }) => [
              styles.menuCard,
              pressed ? styles.pressed : null,
            ]}
          >
            <MenuPhoto photoUrl={item.photoUrl} name={item.name} />
            <View style={styles.menuInfo}>
              <Text style={textStyles.subHeading}>{item.name}</Text>
              {categoryName ? <Text style={styles.categoryText}>{categoryName}</Text> : null}
              <Text style={textStyles.bodyLarge}>${item.price.toFixed(2)}</Text>
              <StatusBadge
                label={item.availability ? 'Available' : 'Unavailable'}
                tone={item.availability ? 'success' : 'danger'}
              />
              {item.dietaryRequirements.tags?.length ? (
                <Text style={styles.tagText}>Dietary: {item.dietaryRequirements.tags.join(', ')}</Text>
              ) : null}
              {item.allergens.tags?.length ? (
                <Text style={styles.tagText}>Allergens: {item.allergens.tags.join(', ')}</Text>
              ) : null}
            </View>
          </Pressable>
        );
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { padding: theme.spacing.xl, gap: theme.spacing.md },
  header: { gap: theme.spacing.md },
  titleRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  dataLabel: { color: colors.textMuted, fontFamily: theme.fonts.bold, fontSize: 13 },
  filters: { gap: theme.spacing.sm },
  filterRow: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  categoryFilters: { flexGrow: 1, minWidth: 180 },
  filterButton: { flexGrow: 1 },
  textFilter: { flexGrow: 1, minWidth: 180 },
  columnWrapper: { gap: theme.spacing.md },
  menuCard: {
    flex: 1,
    minHeight: 220,
    overflow: 'hidden',
    backgroundColor: colors.white,
    borderColor: colors.beanLightGrey,
    borderRadius: theme.radii.lg,
    borderWidth: 1,
    marginBottom: theme.spacing.md,
  },
  pressed: { opacity: 0.8 },
  menuInfo: { gap: theme.spacing.sm, padding: theme.spacing.lg },
  categoryText: { color: colors.textMuted, fontFamily: theme.fonts.regular, fontSize: 13 },
  tagText: { color: colors.textMuted, fontFamily: theme.fonts.regular, fontSize: 13 },
  errorText: { color: colors.danger, fontFamily: theme.fonts.regular, fontSize: 13 },
  paginationText: { color: colors.textMuted, textAlign: 'center', fontSize: 13 },
  footer: { gap: theme.spacing.md },
  welcomeCard: { gap: theme.spacing.sm },
});
