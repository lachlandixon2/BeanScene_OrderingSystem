import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { router } from 'expo-router';

import { AppButton } from '../../components/ui/AppButton';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { EmptyState } from '../../components/ui/EmptyState';
import { LoadingIndicator } from '../../components/ui/LoadingIndicator';
import { RetryableError } from '../../components/ui/RetryableError';
import { MenuPhoto } from '../../components/menu/MenuPhoto';
import { useConnectivity } from '../../connectivity/ConnectivityProvider';
import { useMenu } from '../../menu/MenuProvider';
import { useOrderDraft } from '../../orders/OrderProvider';
import { listCategories } from '../../services/api/categories';
import { ApiError } from '../../services/api/errors';
import { listMenuItems } from '../../services/api/menu';
import { createOrder } from '../../services/api/orders';
import { useTableSelection } from '../../tables/TableProvider';
import { Category, CreateOrder, MenuItem, MenuItemTags } from '../../types/api';
import { colors } from '../../theme/colors';
import { theme } from '../../theme/theme';

const MENU_PAGE_SIZE = 50;

function parseTags(value: string): MenuItemTags | undefined {
  const tags = value.split(',').filter((tag) => tag.trim().length > 0);
  return tags.length ? { tags } : undefined;
}

export default function OrderReviewScreen() {
  const { width } = useWindowDimensions();
  const { selectedTable, selectTable } = useTableSelection();
  const { state: connectivityState } = useConnectivity();
  const { snapshot } = useMenu();
  const {
    items,
    specialRequest,
    notes,
    addItem,
    removeItem,
    setQuantity,
    updateItem,
    setNotes,
    clearDraft,
  } = useOrderDraft();

  const [categories, setCategories] = useState<Category[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [liveMenuLoaded, setLiveMenuLoaded] = useState(false);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [loadingMenu, setLoadingMenu] = useState(false);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState(false);
  const [success, setSuccess] = useState(false);
  const requestId = useRef(0);
  const submissionInProgress = useRef(false);
  const isWide = width >= 900;

  const loadMenu = useCallback(async () => {
    if (connectivityState !== 'connected') {
      setLoadingMenu(false);
      return;
    }

    const request = ++requestId.current;
    setLoadingMenu(true);
    setMenuError(null);
    try {
      const [categoryCollection, firstPage] = await Promise.all([
        listCategories(1, MENU_PAGE_SIZE),
        listMenuItems({ page: 1, limit: MENU_PAGE_SIZE, sortBy: 'name', sortOrder: 'asc' }),
      ]);
      const allItems = [...firstPage.menuItems];
      for (let page = 2; page <= firstPage.pagination.totalPages; page += 1) {
        const collection = await listMenuItems({
          page,
          limit: MENU_PAGE_SIZE,
          sortBy: 'name',
          sortOrder: 'asc',
        });
        allItems.push(...collection.menuItems);
      }

      if (request !== requestId.current) return;
      setCategories(categoryCollection.categories);
      setMenuItems(allItems);
      setLiveMenuLoaded(true);
      setSelectedCategory((current) => current || (
        (categoryCollection.categories.find((category) => category.name.toLowerCase() === 'mains')
          ?? categoryCollection.categories[0])?.id ?? ''
      ));
    } catch (caught) {
      if (request === requestId.current) {
        setMenuError(caught instanceof Error ? caught.message : 'Unable to load the menu.');
      }
    } finally {
      if (request === requestId.current) setLoadingMenu(false);
    }
  }, [connectivityState]);

  useEffect(() => {
    const timeout = setTimeout(() => void loadMenu(), 0);
    return () => {
      clearTimeout(timeout);
      requestId.current += 1;
    };
  }, [loadMenu]);

  const displayCategories = liveMenuLoaded ? categories : snapshot?.categories ?? categories;
  const displayItems = liveMenuLoaded ? menuItems : snapshot?.menuItems ?? menuItems;
  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase();
    return displayItems.filter((item) => {
      const matchesCategory = !selectedCategory || item.category === selectedCategory;
      const searchableText = [
        item.name,
        item.description ?? '',
        ...item.dietaryRequirements.tags ?? [],
        ...item.allergens.tags ?? [],
      ].join(' ').toLowerCase();
      return matchesCategory && (!query || searchableText.includes(query));
    });
  }, [displayItems, search, selectedCategory]);

  async function submitOrder() {
    if (submissionInProgress.current) return;

    if (!selectedTable) {
      setError('Select an available table before sending this order.');
      return;
    }
    if (items.length === 0) {
      setError('Add at least one available menu item.');
      return;
    }
    if (items.some((item) => !Number.isInteger(item.quantity) || item.quantity < 1)) {
      setError('Every quantity must be a positive whole number.');
      return;
    }

    const request: CreateOrder = {
      table: selectedTable.id,
      items: items.map((entry) => {
        const dietaryTags = entry.dietaryRequirements?.tags?.map((tag) => tag.trim()).filter(Boolean);
        const dietaryRequirements = entry.dietaryRequirements
          ? {
            ...(dietaryTags?.length ? { tags: dietaryTags } : {}),
            ...(entry.dietaryRequirements.notes?.trim()
              ? { notes: entry.dietaryRequirements.notes.trim() }
              : {}),
          }
          : undefined;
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
    setError(null);
    setConflict(false);
    try {
      await createOrder(request);
      setSuccess(true);
    } catch (caught) {
      if (caught instanceof ApiError) {
        setConflict(caught.kind === 'conflict');
        setError(caught.fields.length
          ? caught.fields.map((field) =>
            `${field.field ? `${field.field}: ` : ''}${field.message}`).join('\n')
          : caught.message || 'The order could not be sent to the kitchen.');
      } else {
        setError(caught instanceof Error ? caught.message : 'Unable to create the order.');
      }
    } finally {
      submissionInProgress.current = false;
      setSubmitting(false);
    }
  }

  function finishSuccess() {
    clearDraft();
    selectTable(null);
    setSuccess(false);
    router.replace('/(app)/tables');
  }

  const tableLabel = selectedTable
    ? `Table ${selectedTable.tableCode} · ${selectedTable.section}`
    : 'No table selected';
  const orderTotal = items.reduce(
    (total, entry) => total + entry.menuItem.price * entry.quantity,
    0,
  );
  const hasCatalog = displayItems.length > 0;

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={[styles.page, isWide ? styles.widePage : null]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.pageHeading}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Back to tables"
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={styles.backButtonText}>← Back to tables</Text>
        </Pressable>
        <Text style={styles.pageTitle}>Browse the menu</Text>
        <Text style={styles.tableSubtitle}>{tableLabel}</Text>
      </View>

      <View style={[styles.columns, isWide ? styles.wideColumns : null]}>
        <View style={[styles.catalogColumn, isWide ? styles.wideCatalog : null]}>
          <TextInput
            accessibilityLabel="Search menu items by name or ingredient"
            style={styles.searchInput}
            value={search}
            onChangeText={setSearch}
            placeholder="Search menu items by name or ingredient"
            placeholderTextColor={colors.textMuted}
            returnKeyType="search"
          />

          <View style={styles.categoryFilters}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: !selectedCategory }}
              onPress={() => setSelectedCategory('')}
              style={[styles.categoryButton, !selectedCategory ? styles.activeCategory : null]}
            >
              <Text style={[styles.categoryButtonText, !selectedCategory ? styles.activeCategoryText : null]}>
                All
              </Text>
            </Pressable>
            {displayCategories.map((category) => {
              const active = selectedCategory === category.id;
              return (
                <Pressable
                  key={category.id}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => setSelectedCategory(active ? '' : category.id)}
                  style={[styles.categoryButton, active ? styles.activeCategory : null]}
                >
                  <Text style={[styles.categoryButtonText, active ? styles.activeCategoryText : null]}>
                    {category.name}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={[styles.menuCard, isWide ? styles.wideMenuCard : null]}>
            <View style={styles.menuHeading}>
              <Text style={styles.sectionHeading}>
                {selectedCategory
                  ? displayCategories.find((category) => category.id === selectedCategory)?.name ?? 'Menu'
                  : 'All items'}
              </Text>
              <Text style={styles.itemCount}>{filteredItems.length} items</Text>
            </View>

            {loadingMenu && !hasCatalog ? <LoadingIndicator label="Loading menu..." /> : null}
            {menuError ? (
              <RetryableError
                message={menuError}
                onRetry={() => void loadMenu()}
                disabled={loadingMenu || connectivityState !== 'connected'}
              />
            ) : null}
            {connectivityState !== 'connected' && !hasCatalog ? (
              <EmptyState
                title="No cached menu"
                message="Connect to the network to load menu items."
              />
            ) : null}
            {!loadingMenu && hasCatalog && filteredItems.length === 0 ? (
              <Text style={styles.emptyMenu}>No menu items match your search.</Text>
            ) : null}
            {filteredItems.map((item, index) => {
              const dietaryTags = (item.dietaryRequirements.tags ?? [])
                .map((tag) => tag.trim())
                .filter((tag) => tag.length > 0 && tag.toLowerCase() !== 'string');
              return (
                <View
                  key={item.id}
                  style={[
                    styles.menuItemRow,
                    index === filteredItems.length - 1 ? styles.lastMenuItemRow : null,
                  ]}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`View ${item.name} details`}
                    onPress={() => router.push({
                      pathname: '/(app)/menu/[id]',
                      params: { id: item.id },
                    })}
                    style={({ pressed }) => [
                      styles.menuItemDetails,
                      pressed ? styles.pressed : null,
                    ]}
                  >
                    <MenuPhoto
                      photoUrl={item.photoUrl}
                      name={item.name}
                      thumbnail
                      compact={width < 560}
                    />
                    <View style={styles.menuItemInfo}>
                      <Text style={styles.menuItemName}>{item.name}</Text>
                      {item.description ? (
                        <Text style={styles.menuItemDescription}>{item.description}</Text>
                      ) : null}
                    </View>
                  </Pressable>
                  <View style={styles.menuItemActions}>
                    {dietaryTags.length ? (
                      <View style={styles.dietaryBadge}>
                        <Text style={styles.dietaryBadgeText}>{dietaryTags.join(' · ')}</Text>
                      </View>
                    ) : null}
                    {!item.availability ? (
                      <View style={styles.unavailableBadge}>
                        <Text style={styles.unavailableBadgeText}>Unavailable</Text>
                      </View>
                    ) : null}
                    <Text style={styles.menuItemPrice}>${item.price.toFixed(2)}</Text>
                    {item.availability ? (
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Add ${item.name} to order`}
                        onPress={() => addItem(item)}
                        style={({ pressed }) => [styles.addButton, pressed ? styles.pressed : null]}
                      >
                        <Text style={styles.addButtonText}>+ Add</Text>
                      </Pressable>
                    ) : (
                      <Text style={styles.soldOutText}>Sold out</Text>
                    )}
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        <View style={[styles.ticketCard, isWide ? styles.wideTicketCard : null]}>
          <View>
            <View style={styles.ticketHeading}>
              <Text style={styles.ticketTitle}>Order ticket</Text>
              <View style={styles.draftBadge}>
                <Text style={styles.draftBadgeText}>Draft</Text>
              </View>
            </View>
            <Text style={styles.ticketTable}>{tableLabel}</Text>

            <View style={styles.ticketItems}>
              {items.length ? items.map((entry) => {
                const itemId = entry.menuItem.id;
                const itemDetails = [
                  entry.dietaryRequirements?.tags?.join(', '),
                  entry.specialRequest,
                  entry.note,
                ].filter(Boolean).join(' · ');
                const isEditing = editingItemId === itemId;
                return (
                  <View key={itemId} style={styles.ticketItem}>
                    <View style={styles.ticketItemRow}>
                      <Text style={styles.ticketItemName}>
                        {entry.quantity} × {entry.menuItem.name}
                      </Text>
                      <Text style={styles.ticketItemPrice}>
                        ${(entry.menuItem.price * entry.quantity).toFixed(2)}
                      </Text>
                    </View>
                    {itemDetails ? <Text style={styles.itemRequestText}>{itemDetails}</Text> : null}
                    <View style={styles.ticketItemActions}>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Decrease ${entry.menuItem.name} quantity`}
                        onPress={() => entry.quantity === 1
                          ? removeItem(itemId)
                          : setQuantity(itemId, entry.quantity - 1)}
                        style={styles.quantityButton}
                      >
                        <Text style={styles.quantityButtonText}>−</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityLabel={`Increase ${entry.menuItem.name} quantity`}
                        onPress={() => setQuantity(itemId, entry.quantity + 1)}
                        style={styles.quantityButton}
                      >
                        <Text style={styles.quantityButtonText}>+</Text>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        onPress={() => setEditingItemId(isEditing ? null : itemId)}
                        style={styles.requestToggle}
                      >
                        <Text style={styles.requestToggleText}>
                          {isEditing ? 'Hide item requests' : itemDetails ? 'Edit item requests' : 'Add item request'}
                        </Text>
                      </Pressable>
                    </View>
                    {isEditing ? (
                      <View style={styles.itemRequestFields}>
                        <TextInput
                          accessibilityLabel={`${entry.menuItem.name} dietary requirements`}
                          value={(entry.dietaryRequirements?.tags ?? []).join(', ')}
                          onChangeText={(value) => updateItem(itemId, {
                            dietaryRequirements: parseTags(value),
                          })}
                          placeholder="Dietary requirements"
                          placeholderTextColor={colors.textMuted}
                          style={styles.requestInput}
                        />
                        <TextInput
                          accessibilityLabel={`${entry.menuItem.name} special request`}
                          value={entry.specialRequest ?? ''}
                          onChangeText={(value) => updateItem(itemId, { specialRequest: value })}
                          placeholder="Preparation request"
                          placeholderTextColor={colors.textMuted}
                          style={styles.requestInput}
                        />
                        <TextInput
                          accessibilityLabel={`${entry.menuItem.name} kitchen note`}
                          value={entry.note ?? ''}
                          onChangeText={(value) => updateItem(itemId, { note: value })}
                          placeholder="Kitchen note"
                          placeholderTextColor={colors.textMuted}
                          style={styles.requestInput}
                        />
                      </View>
                    ) : null}
                  </View>
                );
              }) : (
                <Text style={styles.emptyTicket}>Add items from the menu to start this order.</Text>
              )}
            </View>

            <View style={styles.orderNotes}>
              <Text style={styles.notesLabel}>Order notes</Text>
              <TextInput
                accessibilityLabel="Order notes"
                value={notes}
                onChangeText={setNotes}
                placeholder="Add a note for the kitchen"
                placeholderTextColor={colors.textMuted}
                multiline
                textAlignVertical="top"
                style={styles.notesInput}
              />
            </View>
          </View>

          <View style={styles.ticketFooter}>
            {error ? (
              <View style={styles.submitError}>
                <Text style={styles.errorText} accessibilityRole="alert">{error}</Text>
                {conflict ? (
                  <AppButton
                    label="Choose another table"
                    variant="secondary"
                    onPress={() => {
                      selectTable(null);
                      setConflict(false);
                      setError(null);
                      router.replace('/(app)/tables');
                    }}
                  />
                ) : (
                  <RetryableError
                    message="The order could not be submitted."
                    onRetry={() => void submitOrder()}
                    disabled={submitting || connectivityState !== 'connected'}
                  />
                )}
              </View>
            ) : null}
            {connectivityState !== 'connected' ? (
              <Text style={styles.errorText}>Reconnect to send this order.</Text>
            ) : null}
            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>Order total</Text>
              <Text style={styles.totalAmount}>${orderTotal.toFixed(2)}</Text>
            </View>
            <AppButton
              label={submitting ? 'Sending to kitchen...' : 'Send to kitchen'}
              disabled={
                submitting
                || connectivityState !== 'connected'
                || !selectedTable
                || items.length === 0
              }
              onPress={() => void submitOrder()}
              style={styles.sendButton}
            />
            <Text style={styles.submissionHint}>Date and time are recorded on submission.</Text>
          </View>
        </View>
      </View>

      <ConfirmationDialog
        visible={success}
        title="Order sent"
        message="The kitchen has received the order."
        confirmLabel="Done"
        onConfirm={finishSuccess}
        onCancel={finishSuccess}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  page: {
    width: '100%',
    gap: theme.spacing.md,
    padding: theme.spacing.lg,
    paddingBottom: theme.spacing.xxl,
  },
  widePage: {
    maxWidth: 1500,
    alignSelf: 'center',
    paddingHorizontal: theme.spacing.xl,
    paddingTop: theme.spacing.lg,
  },
  pageHeading: { gap: theme.spacing.xs },
  backButton: { minHeight: 40, justifyContent: 'center', alignSelf: 'flex-start' },
  backButtonText: { color: colors.beanMidBlue, fontFamily: theme.fonts.bold, fontSize: 14 },
  pageTitle: {
    color: colors.beanLightBlue,
    fontFamily: theme.fonts.lightHeading,
    fontSize: 34,
  },
  tableSubtitle: {
    color: colors.beanMidBlue,
    fontFamily: theme.fonts.regular,
    fontSize: 15,
  },
  columns: { gap: theme.spacing.md },
  wideColumns: { flexDirection: 'row', alignItems: 'stretch', gap: theme.spacing.lg },
  catalogColumn: { gap: theme.spacing.md },
  wideCatalog: { flex: 2, minWidth: 0 },
  searchInput: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: colors.beanLightGrey,
    borderRadius: theme.radii.md,
    backgroundColor: colors.white,
    color: colors.beanDarkBlue,
    fontFamily: theme.fonts.regular,
    fontSize: 15,
    paddingHorizontal: theme.spacing.md,
  },
  categoryFilters: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  categoryButton: {
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.beanLightGrey,
    borderRadius: theme.radii.md,
    backgroundColor: colors.white,
    paddingHorizontal: theme.spacing.md,
  },
  activeCategory: { backgroundColor: '#DDF1F4', borderColor: '#DDF1F4' },
  categoryButtonText: { color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 13 },
  activeCategoryText: { color: colors.beanDarkBlue },
  menuCard: {
    backgroundColor: colors.white,
    borderColor: colors.beanLightGrey,
    borderWidth: 1,
    borderRadius: theme.radii.lg,
    paddingHorizontal: theme.spacing.md,
  },
  wideMenuCard: { flex: 1, minHeight: 590 },
  menuHeading: {
    minHeight: 39,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomColor: colors.beanLightGrey,
    borderBottomWidth: 1,
  },
  sectionHeading: { color: colors.beanMidBlue, fontFamily: theme.fonts.lightHeading, fontSize: 18 },
  itemCount: { color: colors.beanMidBlue, fontFamily: theme.fonts.regular, fontSize: 13 },
  menuItemRow: {
    minHeight: 78,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
    borderBottomColor: colors.beanLightGrey,
    borderBottomWidth: 1,
    paddingVertical: theme.spacing.sm,
  },
  lastMenuItemRow: { borderBottomWidth: 0 },
  menuItemDetails: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  menuItemInfo: { flex: 1, minWidth: 0, gap: theme.spacing.xs },
  menuItemName: { color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 16 },
  menuItemDescription: { color: colors.beanMidBlue, fontFamily: theme.fonts.regular, fontSize: 13 },
  menuItemActions: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'flex-end', gap: theme.spacing.sm },
  dietaryBadge: {
    backgroundColor: '#DDF1F4',
    borderRadius: theme.radii.sm,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  dietaryBadgeText: { color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 12 },
  menuItemPrice: { color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 14 },
  addButton: {
    minWidth: 62,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.beanLightGrey,
    borderRadius: theme.radii.md,
    backgroundColor: colors.white,
    paddingHorizontal: theme.spacing.sm,
  },
  addButtonText: { color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 13 },
  unavailableBadge: {
    borderRadius: theme.radii.sm,
    backgroundColor: colors.beanPaleGold,
    paddingHorizontal: theme.spacing.sm,
    paddingVertical: theme.spacing.xs,
  },
  unavailableBadgeText: { color: '#705800', fontFamily: theme.fonts.bold, fontSize: 12 },
  soldOutText: { color: colors.beanMidBlue, fontFamily: theme.fonts.regular, fontSize: 13 },
  emptyMenu: { color: colors.textMuted, fontFamily: theme.fonts.regular, paddingVertical: theme.spacing.lg },
  ticketCard: {
    minHeight: 520,
    justifyContent: 'space-between',
    gap: theme.spacing.lg,
    backgroundColor: colors.white,
    borderColor: colors.beanLightGrey,
    borderWidth: 1,
    borderRadius: theme.radii.lg,
    padding: theme.spacing.lg,
  },
  wideTicketCard: { flex: 1, minWidth: 290, minHeight: 590 },
  ticketHeading: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  ticketTitle: { color: colors.beanMidBlue, fontFamily: theme.fonts.lightHeading, fontSize: 23 },
  draftBadge: { backgroundColor: '#DDF1F4', borderRadius: theme.radii.sm, paddingHorizontal: theme.spacing.sm, paddingVertical: theme.spacing.xs },
  draftBadgeText: { color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 12 },
  ticketTable: {
    color: colors.beanMidBlue,
    fontFamily: theme.fonts.bold,
    fontSize: 14,
    marginTop: theme.spacing.md,
    paddingBottom: theme.spacing.md,
    borderBottomColor: colors.beanLightGrey,
    borderBottomWidth: 1,
  },
  ticketItems: { gap: theme.spacing.md },
  ticketItem: { gap: theme.spacing.xs, paddingTop: theme.spacing.sm },
  ticketItemRow: { flexDirection: 'row', justifyContent: 'space-between', gap: theme.spacing.sm },
  ticketItemName: { flex: 1, color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 14 },
  ticketItemPrice: { color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 14 },
  itemRequestText: { color: colors.beanMidBlue, fontFamily: theme.fonts.regular, fontSize: 13 },
  ticketItemActions: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.xs },
  quantityButton: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.beanLightGrey,
    borderRadius: theme.radii.sm,
  },
  quantityButtonText: { color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 16 },
  requestToggle: { paddingHorizontal: theme.spacing.sm, paddingVertical: theme.spacing.xs },
  requestToggleText: { color: colors.beanMidBlue, fontFamily: theme.fonts.regular, fontSize: 12 },
  itemRequestFields: { gap: theme.spacing.sm, paddingTop: theme.spacing.xs },
  requestInput: {
    minHeight: 40,
    borderWidth: 1,
    borderColor: colors.beanLightGrey,
    borderRadius: theme.radii.md,
    backgroundColor: colors.white,
    color: colors.beanDarkBlue,
    fontFamily: theme.fonts.regular,
    fontSize: 13,
    paddingHorizontal: theme.spacing.md,
  },
  emptyTicket: { color: colors.textMuted, fontFamily: theme.fonts.regular, fontSize: 14, paddingTop: theme.spacing.md },
  orderNotes: { gap: theme.spacing.sm, marginTop: theme.spacing.lg },
  notesLabel: { color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 13 },
  notesInput: {
    minHeight: 58,
    borderWidth: 1,
    borderColor: colors.beanLightGrey,
    borderRadius: theme.radii.md,
    backgroundColor: colors.white,
    color: colors.beanDarkBlue,
    fontFamily: theme.fonts.regular,
    fontSize: 14,
    padding: theme.spacing.md,
  },
  ticketFooter: { gap: theme.spacing.md, marginTop: theme.spacing.lg },
  submitError: { gap: theme.spacing.sm },
  errorText: { color: colors.danger, fontFamily: theme.fonts.bold, fontSize: 13 },
  totalRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  totalLabel: { color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 14 },
  totalAmount: { color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 14 },
  sendButton: {
    minHeight: 50,
    borderRadius: theme.radii.md,
    backgroundColor: colors.beanLightBlue,
    borderColor: colors.beanLightBlue,
  },
  submissionHint: { color: colors.beanMidBlue, fontFamily: theme.fonts.regular, fontSize: 13 },
  pressed: { opacity: 0.75 },
});
