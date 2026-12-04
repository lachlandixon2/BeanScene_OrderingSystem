import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect } from 'expo-router';

import { useAuth } from '../../../auth/AuthProvider';
import { AppCard } from '../../../components/ui/AppCard';
import { AppButton } from '../../../components/ui/AppButton';
import { AppTextInput } from '../../../components/ui/AppTextInput';
import { ConfirmationDialog } from '../../../components/ui/ConfirmationDialog';
import { LoadingIndicator } from '../../../components/ui/LoadingIndicator';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { useConnectivity } from '../../../connectivity/ConnectivityProvider';
import { ApiError } from '../../../services/api/errors';
import {
  createTable,
  deleteTable,
  listTables,
  patchTable,
  replaceTable,
} from '../../../services/api/tables';
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  patchCategory,
  replaceCategory,
} from '../../../services/api/categories';
import {
  createMenuItem,
  deleteMenuItem,
  getMenuItem,
  listMenuItems,
  patchMenuItem,
  replaceMenuItem,
} from '../../../services/api/menu';
import {
  createStaff,
  deleteStaff,
  getStaff,
  listStaff,
  patchStaff,
  replaceStaff,
} from '../../../services/api/staff';
import {
  Category,
  MenuItem,
  MenuItemCreate,
  MenuItemPatch,
  Pagination,
  StaffAccount,
  StaffPatch,
  StaffRole,
  Table,
  TableStatus,
} from '../../../types/api';
import { colors } from '../../../theme/colors';
import { textStyles, theme } from '../../../theme/theme';

const TABLE_STATUSES: TableStatus[] = ['Available', 'Occupied', 'Reserved', 'Out of service'];
const EMPTY_PAGINATION: Pagination = { page: 1, limit: 20, total: 0, totalPages: 1 };

export default function ManagerScreen() {
  const { staff } = useAuth();
  const { state: connectivityState } = useConnectivity();
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [categoryName, setCategoryName] = useState('');
  const [categoryDescription, setCategoryDescription] = useState('');
  const [categoryPagination, setCategoryPagination] = useState<Pagination>(EMPTY_PAGINATION);
  const [categoryPage, setCategoryPage] = useState(1);
  const [categoryLoading, setCategoryLoading] = useState(false);
  const [categorySaving, setCategorySaving] = useState(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);
  const [categoryFieldErrors, setCategoryFieldErrors] = useState<Record<string, string>>({});
  const [categoryDeleteVisible, setCategoryDeleteVisible] = useState(false);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuCategories, setMenuCategories] = useState<Category[]>([]);
  const [selectedMenuItem, setSelectedMenuItem] = useState<MenuItem | null>(null);
  const [menuName, setMenuName] = useState('');
  const [menuDescription, setMenuDescription] = useState('');
  const [menuPrice, setMenuPrice] = useState('');
  const [menuCategory, setMenuCategory] = useState('');
  const [menuPhotoUrl, setMenuPhotoUrl] = useState('');
  const [menuAllergenTags, setMenuAllergenTags] = useState('');
  const [menuAllergenNotes, setMenuAllergenNotes] = useState('');
  const [menuDietaryTags, setMenuDietaryTags] = useState('');
  const [menuDietaryNotes, setMenuDietaryNotes] = useState('');
  const [menuAvailability, setMenuAvailability] = useState(true);
  const [menuPagination, setMenuPagination] = useState<Pagination>(EMPTY_PAGINATION);
  const [menuPage, setMenuPage] = useState(1);
  const [menuLoading, setMenuLoading] = useState(false);
  const [menuSaving, setMenuSaving] = useState(false);
  const [menuError, setMenuError] = useState<string | null>(null);
  const [menuFieldErrors, setMenuFieldErrors] = useState<Record<string, string>>({});
  const [menuDeleteVisible, setMenuDeleteVisible] = useState(false);
  const [staffAccounts, setStaffAccounts] = useState<StaffAccount[]>([]);
  const [selectedStaff, setSelectedStaff] = useState<StaffAccount | null>(null);
  const [staffName, setStaffName] = useState('');
  const [staffEmail, setStaffEmail] = useState('');
  const [staffPassword, setStaffPassword] = useState('');
  const [staffRole, setStaffRole] = useState<StaffRole>('staff');
  const [staffPagination, setStaffPagination] = useState<Pagination>(EMPTY_PAGINATION);
  const [staffPage, setStaffPage] = useState(1);
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffSaving, setStaffSaving] = useState(false);
  const [staffError, setStaffError] = useState<string | null>(null);
  const [staffFieldErrors, setStaffFieldErrors] = useState<Record<string, string>>({});
  const [staffDeleteVisible, setStaffDeleteVisible] = useState(false);
  const [tables, setTables] = useState<Table[]>([]);
  const [selected, setSelected] = useState<Table | null>(null);
  const [tableNumber, setTableNumber] = useState('');
  const [section, setSection] = useState('');
  const [capacity, setCapacity] = useState('');
  const [status, setStatus] = useState<TableStatus>('Available');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [deleteVisible, setDeleteVisible] = useState(false);

  const loadTables = useCallback(async () => {
    if (connectivityState !== 'connected') return;
    setLoading(true);
    setError(null);
    try {
      const collection = await listTables(1, 50);
      setTables(collection.tables);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Unable to load tables.');
    } finally {
      setLoading(false);
    }
  }, [connectivityState]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadTables();
    }, 0);
    return () => clearTimeout(timeout);
  }, [loadTables]);

  const loadCategories = useCallback(async (page: number) => {
    if (connectivityState !== 'connected') return;
    setCategoryLoading(true);
    setCategoryError(null);
    try {
      const collection = await listCategories(page, 20);
      setCategories(collection.categories);
      setCategoryPagination(collection.pagination);
      setCategoryPage(collection.pagination.page);
    } catch (caught) {
      setCategoryError(caught instanceof Error ? caught.message : 'Unable to load categories.');
    } finally {
      setCategoryLoading(false);
    }
  }, [connectivityState]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadCategories(1);
    }, 0);
    return () => clearTimeout(timeout);
  }, [loadCategories]);

  const loadMenuItems = useCallback(async (page: number) => {
    if (connectivityState !== 'connected') return;
    setMenuLoading(true);
    setMenuError(null);
    try {
      const [menuCollection, categoryCollection] = await Promise.all([
        listMenuItems({ page, limit: 20 }),
        listCategories(1, 50),
      ]);
      setMenuItems(menuCollection.menuItems);
      setMenuPagination(menuCollection.pagination);
      setMenuPage(menuCollection.pagination.page);
      setMenuCategories(categoryCollection.categories);
    } catch (caught) {
      setMenuError(caught instanceof Error ? caught.message : 'Unable to load menu items.');
    } finally {
      setMenuLoading(false);
    }
  }, [connectivityState]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadMenuItems(1);
    }, 0);
    return () => clearTimeout(timeout);
  }, [loadMenuItems]);

  const loadStaff = useCallback(async (page: number) => {
    if (connectivityState !== 'connected') return;
    setStaffLoading(true);
    setStaffError(null);
    try {
      const collection = await listStaff(page, 20);
      setStaffAccounts(collection.accounts);
      setStaffPagination(collection.pagination);
      setStaffPage(collection.pagination.page);
    } catch (caught) {
      setStaffError(caught instanceof Error ? caught.message : 'Unable to load staff accounts.');
    } finally {
      setStaffLoading(false);
    }
  }, [connectivityState]);

  useEffect(() => {
    const timeout = setTimeout(() => {
      void loadStaff(1);
    }, 0);
    return () => clearTimeout(timeout);
  }, [loadStaff]);

  if (staff?.role !== 'manager') return <Redirect href="/(app)" />;

  function selectTable(table: Table) {
    setSelected(table);
    setTableNumber(String(table.tableNumber));
    setSection(table.section);
    setCapacity(String(table.capacity));
    setStatus(table.status);
    setError(null);
    setFieldErrors({});
  }

  function resetForm() {
    setSelected(null);
    setTableNumber('');
    setSection('');
    setCapacity('');
    setStatus('Available');
    setError(null);
    setFieldErrors({});
  }

  function resetCategoryForm() {
    setSelectedCategory(null);
    setCategoryName('');
    setCategoryDescription('');
    setCategoryError(null);
    setCategoryFieldErrors({});
  }

  async function selectCategory(category: Category) {
    setCategorySaving(true);
    setCategoryError(null);
    setCategoryFieldErrors({});
    try {
      const detail = await getCategory(category.id);
      setSelectedCategory(detail);
      setCategoryName(detail.name);
      setCategoryDescription(detail.description ?? '');
    } catch (caught) {
      showCategoryError(caught);
    } finally {
      setCategorySaving(false);
    }
  }

  function showCategoryError(caught: unknown) {
    if (caught instanceof ApiError) {
      setCategoryError(caught.message);
      setCategoryFieldErrors(Object.fromEntries(
        caught.fields
          .filter((field) => field.field)
          .map((field) => [field.field as string, field.message]),
      ));
      return;
    }
    setCategoryError(caught instanceof Error ? caught.message : 'Unable to complete the category operation.');
  }

  function validateCategory(): boolean {
    const nextErrors: Record<string, string> = {};
    if (!categoryName.trim()) nextErrors.name = 'Category name is required.';
    setCategoryFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  async function saveCategory() {
    if (!validateCategory()) return;
    setCategorySaving(true);
    setCategoryError(null);
    try {
      const request = {
        name: categoryName.trim(),
        ...(categoryDescription.trim() ? { description: categoryDescription.trim() } : {}),
      };
      if (selectedCategory) {
        await replaceCategory(selectedCategory.id, request);
        Alert.alert('Success', 'Category replaced.');
      } else {
        await createCategory(request);
        Alert.alert('Success', 'Category created.');
      }
      resetCategoryForm();
      await loadCategories(categoryPage);
    } catch (caught) {
      showCategoryError(caught);
    } finally {
      setCategorySaving(false);
    }
  }

  async function patchSelectedCategory() {
    if (!selectedCategory || !validateCategory()) return;
    const request: { name?: string; description?: string } = {};
    if (categoryName.trim() !== selectedCategory.name) request.name = categoryName.trim();
    if (categoryDescription.trim() !== (selectedCategory.description ?? '')) {
      request.description = categoryDescription.trim();
    }
    if (Object.keys(request).length === 0) {
      setCategoryError('Change the name or description before applying a partial update.');
      return;
    }
    setCategorySaving(true);
    setCategoryError(null);
    try {
      await patchCategory(selectedCategory.id, request);
      resetCategoryForm();
      await loadCategories(categoryPage);
      Alert.alert('Success', 'Category updated.');
    } catch (caught) {
      showCategoryError(caught);
    } finally {
      setCategorySaving(false);
    }
  }

  async function confirmCategoryDelete() {
    if (!selectedCategory) return;
    setCategoryDeleteVisible(false);
    setCategorySaving(true);
    setCategoryError(null);
    try {
      await deleteCategory(selectedCategory.id);
      resetCategoryForm();
      await loadCategories(categoryPage);
      Alert.alert('Success', 'Category deleted.');
    } catch (caught) {
      showCategoryError(caught);
    } finally {
      setCategorySaving(false);
    }
  }

  function resetMenuForm() {
    setSelectedMenuItem(null);
    setMenuName('');
    setMenuDescription('');
    setMenuPrice('');
    setMenuCategory('');
    setMenuPhotoUrl('');
    setMenuAllergenTags('');
    setMenuAllergenNotes('');
    setMenuDietaryTags('');
    setMenuDietaryNotes('');
    setMenuAvailability(true);
    setMenuError(null);
    setMenuFieldErrors({});
  }

  async function selectMenuItem(menuItem: MenuItem) {
    setMenuSaving(true);
    setMenuError(null);
    setMenuFieldErrors({});
    try {
      const detail = await getMenuItem(menuItem.id);
      setSelectedMenuItem(detail);
      setMenuName(detail.name);
      setMenuDescription(detail.description ?? '');
      setMenuPrice(String(detail.price));
      setMenuCategory(detail.category);
      setMenuPhotoUrl(detail.photoUrl ?? '');
      setMenuAllergenTags(detail.allergens.tags?.join(', ') ?? '');
      setMenuAllergenNotes(detail.allergens.notes ?? '');
      setMenuDietaryTags(detail.dietaryRequirements.tags?.join(', ') ?? '');
      setMenuDietaryNotes(detail.dietaryRequirements.notes ?? '');
      setMenuAvailability(detail.availability);
    } catch (caught) {
      showMenuError(caught);
    } finally {
      setMenuSaving(false);
    }
  }

  function showMenuError(caught: unknown) {
    if (caught instanceof ApiError) {
      setMenuError(caught.message);
      setMenuFieldErrors(Object.fromEntries(
        caught.fields
          .filter((field) => field.field)
          .map((field) => [field.field as string, field.message]),
      ));
      return;
    }
    setMenuError(caught instanceof Error ? caught.message : 'Unable to complete the menu item operation.');
  }

  function parseTagList(value: string): string[] | undefined {
    const tags = value.split(',').map((tag) => tag.trim()).filter(Boolean);
    return tags.length > 0 ? tags : undefined;
  }

  function validateMenu(): { price: number } | null {
    const price = Number(menuPrice);
    const nextErrors: Record<string, string> = {};
    if (!menuName.trim()) nextErrors.name = 'Menu item name is required.';
    if (!Number.isFinite(price) || price < 0) nextErrors.price = 'Price must be zero or greater.';
    if (!menuCategory.trim()) nextErrors.category = 'A category is required.';
    else if (!/^[a-fA-F0-9]{24}$/.test(menuCategory)) {
      nextErrors.category = 'Category must be a valid 24-character ID.';
    } else if (!menuCategories.some((category) => category.id === menuCategory)) {
      nextErrors.category = 'The selected category could not be found.';
    }
    setMenuFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0 ? { price } : null;
  }

  function menuCreateRequest(price: number): MenuItemCreate {
    const allergens = {
      ...(parseTagList(menuAllergenTags) ? { tags: parseTagList(menuAllergenTags) } : {}),
      ...(menuAllergenNotes.trim() ? { notes: menuAllergenNotes.trim() } : {}),
    };
    const dietaryRequirements = {
      ...(parseTagList(menuDietaryTags) ? { tags: parseTagList(menuDietaryTags) } : {}),
      ...(menuDietaryNotes.trim() ? { notes: menuDietaryNotes.trim() } : {}),
    };
    return {
      name: menuName.trim(),
      ...(menuDescription.trim() ? { description: menuDescription.trim() } : {}),
      price,
      category: menuCategory,
      ...(menuPhotoUrl.trim() ? { photoUrl: menuPhotoUrl.trim() } : {}),
      ...(Object.keys(allergens).length ? { allergens } : {}),
      ...(Object.keys(dietaryRequirements).length ? { dietaryRequirements } : {}),
      availability: menuAvailability,
    };
  }

  async function saveMenuItem() {
    const values = validateMenu();
    if (!values) return;
    const replacing = selectedMenuItem !== null;
    setMenuSaving(true);
    setMenuError(null);
    try {
      const request = menuCreateRequest(values.price);
      if (replacing && selectedMenuItem) {
        await replaceMenuItem(selectedMenuItem.id, request);
      } else {
        await createMenuItem(request);
      }
      resetMenuForm();
      await loadMenuItems(menuPage);
      Alert.alert('Success', replacing ? 'Menu item replaced.' : 'Menu item created.');
    } catch (caught) {
      showMenuError(caught);
    } finally {
      setMenuSaving(false);
    }
  }

  async function patchSelectedMenuItem() {
    if (!selectedMenuItem) return;
    const values = validateMenu();
    if (!values) return;
    const request: MenuItemPatch = {};
    if (menuName.trim() !== selectedMenuItem.name) request.name = menuName.trim();
    if (menuDescription.trim() !== (selectedMenuItem.description ?? '')) {
      request.description = menuDescription.trim() ? menuDescription.trim() : null;
    }
    if (values.price !== selectedMenuItem.price) request.price = values.price;
    if (menuCategory !== selectedMenuItem.category) request.category = menuCategory;
    if (menuPhotoUrl.trim() !== (selectedMenuItem.photoUrl ?? '')) {
      request.photoUrl = menuPhotoUrl.trim() ? menuPhotoUrl.trim() : null;
    }
    if (menuAvailability !== selectedMenuItem.availability) {
      request.availability = menuAvailability;
    }

    const allergenTags = parseTagList(menuAllergenTags);
    const allergenNotes = menuAllergenNotes.trim();
    if (JSON.stringify(allergenTags ?? []) !== JSON.stringify(selectedMenuItem.allergens.tags ?? [])
      || allergenNotes !== (selectedMenuItem.allergens.notes ?? '')) {
      request.allergens = {
        ...(allergenTags ? { tags: allergenTags } : {}),
        ...(allergenNotes ? { notes: allergenNotes } : {}),
      };
    }

    const dietaryTags = parseTagList(menuDietaryTags);
    const dietaryNotes = menuDietaryNotes.trim();
    if (JSON.stringify(dietaryTags ?? []) !== JSON.stringify(selectedMenuItem.dietaryRequirements.tags ?? [])
      || dietaryNotes !== (selectedMenuItem.dietaryRequirements.notes ?? '')) {
      request.dietaryRequirements = {
        ...(dietaryTags ? { tags: dietaryTags } : {}),
        ...(dietaryNotes ? { notes: dietaryNotes } : {}),
      };
    }

    if (Object.keys(request).length === 0) {
      setMenuError('Change at least one menu item field before applying a partial update.');
      return;
    }
    setMenuSaving(true);
    setMenuError(null);
    try {
      await patchMenuItem(selectedMenuItem.id, request);
      resetMenuForm();
      await loadMenuItems(menuPage);
      Alert.alert('Success', 'Menu item updated.');
    } catch (caught) {
      showMenuError(caught);
    } finally {
      setMenuSaving(false);
    }
  }

  async function confirmMenuDelete() {
    if (!selectedMenuItem) return;
    setMenuDeleteVisible(false);
    setMenuSaving(true);
    setMenuError(null);
    try {
      await deleteMenuItem(selectedMenuItem.id);
      resetMenuForm();
      await loadMenuItems(menuPage);
      Alert.alert('Success', 'Menu item deleted.');
    } catch (caught) {
      showMenuError(caught);
    } finally {
      setMenuSaving(false);
    }
  }

  function resetStaffForm() {
    setSelectedStaff(null);
    setStaffName('');
    setStaffEmail('');
    setStaffPassword('');
    setStaffRole('staff');
    setStaffError(null);
    setStaffFieldErrors({});
  }

  async function selectStaff(account: StaffAccount) {
    setStaffSaving(true);
    setStaffError(null);
    setStaffFieldErrors({});
    try {
      const detail = await getStaff(account.id);
      setSelectedStaff(detail);
      setStaffName(detail.name);
      setStaffEmail(detail.email);
      setStaffPassword('');
      setStaffRole(detail.role);
    } catch (caught) {
      showStaffError(caught);
    } finally {
      setStaffSaving(false);
    }
  }

  function validateStaff(requirePassword: boolean): boolean {
    const nextErrors: Record<string, string> = {};
    if (!staffName.trim()) nextErrors.name = 'Name is required.';
    if (!staffEmail.trim()) {
      nextErrors.email = 'Email is required.';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(staffEmail.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (requirePassword && !staffPassword) nextErrors.password = 'Password is required.';
    setStaffFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  }

  function showStaffError(caught: unknown) {
    if (caught instanceof ApiError) {
      setStaffError(caught.message);
      setStaffFieldErrors(Object.fromEntries(
        caught.fields
          .filter((field) => field.field)
          .map((field) => [field.field as string, field.message]),
      ));
      return;
    }
    setStaffError(caught instanceof Error ? caught.message : 'Unable to complete the staff operation.');
  }

  async function saveStaff() {
    if (!validateStaff(!selectedStaff)) return;
    setStaffSaving(true);
    setStaffError(null);
    try {
      if (selectedStaff) {
        await replaceStaff(selectedStaff.id, {
          name: staffName.trim(),
          email: staffEmail.trim(),
          ...(staffPassword ? { password: staffPassword } : {}),
          role: selectedStaff.id === staff?.id ? selectedStaff.role : staffRole,
        });
      } else {
        await createStaff({
          name: staffName.trim(),
          email: staffEmail.trim(),
          password: staffPassword,
          role: staffRole,
        });
      }
      resetStaffForm();
      await loadStaff(staffPage);
      Alert.alert('Success', selectedStaff ? 'Staff account updated.' : 'Staff account created.');
    } catch (caught) {
      showStaffError(caught);
    } finally {
      setStaffSaving(false);
    }
  }

  async function patchSelectedStaff() {
    if (!selectedStaff || !validateStaff(false)) return;
    const request: StaffPatch = {};
    if (staffName.trim() !== selectedStaff.name) request.name = staffName.trim();
    if (staffEmail.trim() !== selectedStaff.email) request.email = staffEmail.trim();
    if (staffPassword) request.password = staffPassword;
    if (selectedStaff.id !== staff?.id && staffRole !== selectedStaff.role) {
      request.role = staffRole;
    }
    if (Object.keys(request).length === 0) {
      setStaffError('Change at least one staff field before applying a partial update.');
      return;
    }
    setStaffSaving(true);
    setStaffError(null);
    try {
      await patchStaff(selectedStaff.id, request);
      resetStaffForm();
      await loadStaff(staffPage);
      Alert.alert('Success', 'Staff account updated.');
    } catch (caught) {
      showStaffError(caught);
    } finally {
      setStaffSaving(false);
    }
  }

  async function confirmStaffDelete() {
    if (!selectedStaff) return;
    setStaffDeleteVisible(false);
    setStaffSaving(true);
    setStaffError(null);
    try {
      await deleteStaff(selectedStaff.id);
      resetStaffForm();
      await loadStaff(staffPage);
      Alert.alert('Success', 'Staff account deleted.');
    } catch (caught) {
      showStaffError(caught);
    } finally {
      setStaffSaving(false);
    }
  }

  function validate(): { tableNumber: number; capacity: number } | null {
    const parsedNumber = Number(tableNumber);
    const parsedCapacity = Number(capacity);
    const nextErrors: Record<string, string> = {};
    if (!Number.isInteger(parsedNumber) || parsedNumber <= 0) {
      nextErrors.tableNumber = 'Table number must be a positive whole number.';
    }
    if (!section.trim()) nextErrors.section = 'Section is required.';
    if (!Number.isInteger(parsedCapacity) || parsedCapacity <= 0) {
      nextErrors.capacity = 'Capacity must be a positive whole number.';
    }
    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0
      ? { tableNumber: parsedNumber, capacity: parsedCapacity }
      : null;
  }

  function showCaughtError(caught: unknown) {
    if (caught instanceof ApiError) {
      setError(caught.kind === 'conflict'
        ? caught.message
        : caught.message);
      setFieldErrors(Object.fromEntries(
        caught.fields
          .filter((field) => field.field)
          .map((field) => [field.field as string, field.message]),
      ));
      return;
    }
    setError(caught instanceof Error ? caught.message : 'Unable to complete the table operation.');
  }

  async function saveTable() {
    const values = validate();
    if (!values) return;
    setSaving(true);
    setError(null);
    try {
      const request = {
        tableNumber: values.tableNumber,
        section: section.trim(),
        capacity: values.capacity,
        status,
      };
      if (selected) {
        await replaceTable(selected.id, request);
      } else {
        await createTable(request);
      }
      resetForm();
      await loadTables();
      Alert.alert('Success', selected ? 'Table updated.' : 'Table created.');
    } catch (caught) {
      showCaughtError(caught);
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus() {
    if (!selected) return;
    setSaving(true);
    setError(null);
    try {
      await patchTable(selected.id, { status });
      await loadTables();
      Alert.alert('Success', 'Table status updated.');
    } catch (caught) {
      showCaughtError(caught);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!selected) return;
    setDeleteVisible(false);
    setSaving(true);
    setError(null);
    try {
      await deleteTable(selected.id);
      resetForm();
      await loadTables();
      Alert.alert('Success', 'Table deleted.');
    } catch (caught) {
      showCaughtError(caught);
    } finally {
      setSaving(false);
    }
  }

  function cycleStatus() {
    const index = TABLE_STATUSES.indexOf(status);
    setStatus(TABLE_STATUSES[(index + 1) % TABLE_STATUSES.length]);
  }

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={textStyles.headingLarge}>Staff administration</Text>
      {staffLoading ? <LoadingIndicator label="Loading staff..." /> : null}
      {staffError ? <Text style={styles.errorText}>{staffError}</Text> : null}
      {connectivityState !== 'connected' ? (
        <Text style={styles.errorText}>Staff changes are unavailable while offline.</Text>
      ) : null}

      <AppCard style={styles.formCard}>
        <Text style={textStyles.subHeading}>
          {selectedStaff ? `Edit ${selectedStaff.name}` : 'Create staff account'}
        </Text>
        {selectedStaff ? (
          <View style={styles.menuDetail}>
            <Text style={styles.detailText}>ID: {selectedStaff.id}</Text>
            <Text style={styles.detailText}>Leave password blank to keep it unchanged.</Text>
          </View>
        ) : null}
        <AppTextInput
          label="Name"
          value={staffName}
          onChangeText={setStaffName}
          error={staffFieldErrors.name}
        />
        <AppTextInput
          label="Email"
          value={staffEmail}
          onChangeText={setStaffEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          error={staffFieldErrors.email}
        />
        <AppTextInput
          label={selectedStaff ? 'New password (optional)' : 'Password'}
          value={staffPassword}
          onChangeText={setStaffPassword}
          secureTextEntry
          error={staffFieldErrors.password}
        />
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Role</Text>
          <StatusBadge label={staffRole} />
        </View>
        {selectedStaff?.id === staff?.id ? (
          <Text style={styles.detailText}>Your own role cannot be changed.</Text>
        ) : (
          <AppButton
            label={`Change role: ${staffRole}`}
            variant="secondary"
            onPress={() => setStaffRole((current) => current === 'staff' ? 'manager' : 'staff')}
          />
        )}
        <View style={styles.actions}>
          <AppButton
            label={staffSaving ? 'Saving...' : selectedStaff ? 'Replace staff' : 'Create staff'}
            disabled={staffSaving || connectivityState !== 'connected'}
            onPress={() => void saveStaff()}
            style={styles.actionButton}
          />
          {selectedStaff ? (
            <>
              <AppButton
                label="Partial update"
                variant="secondary"
                disabled={staffSaving || connectivityState !== 'connected'}
                onPress={() => void patchSelectedStaff()}
                style={styles.actionButton}
              />
              <AppButton
                label="Delete"
                variant="secondary"
                disabled={staffSaving || connectivityState !== 'connected' || selectedStaff.id === staff?.id}
                onPress={() => setStaffDeleteVisible(true)}
                style={styles.actionButton}
              />
              <AppButton
                label="Cancel edit"
                variant="secondary"
                onPress={resetStaffForm}
                style={styles.actionButton}
              />
            </>
          ) : null}
        </View>
      </AppCard>

      <View style={styles.list}>
        {staffAccounts.map((account) => (
          <AppCard key={account.id}>
            <Text style={textStyles.subHeading}>{account.name}</Text>
            <Text style={styles.detailText}>ID: {account.id}</Text>
            <Text style={styles.detailText}>Email: {account.email}</Text>
            <Text style={styles.detailText}>Role: {account.role}</Text>
            <AppButton
              label="View and edit"
              variant={selectedStaff?.id === account.id ? 'primary' : 'secondary'}
              onPress={() => void selectStaff(account)}
              disabled={staffSaving || connectivityState !== 'connected'}
            />
          </AppCard>
        ))}
      </View>
      {staffPagination.totalPages > 1 ? (
        <View style={styles.paginationRow}>
          <AppButton
            label="Previous"
            variant="secondary"
            disabled={staffLoading || staffPage <= 1}
            onPress={() => void loadStaff(staffPage - 1)}
            style={styles.actionButton}
          />
          <Text style={styles.paginationText}>
            Page {staffPagination.page} of {staffPagination.totalPages}
          </Text>
          <AppButton
            label="Next"
            variant="secondary"
            disabled={staffLoading || staffPage >= staffPagination.totalPages}
            onPress={() => void loadStaff(staffPage + 1)}
            style={styles.actionButton}
          />
        </View>
      ) : null}

      <ConfirmationDialog
        visible={staffDeleteVisible}
        title="Delete staff account"
        message={selectedStaff
          ? `Delete ${selectedStaff.name}? This cannot be undone.`
          : 'Delete this staff account?'}
        confirmLabel="Delete"
        onConfirm={() => void confirmStaffDelete()}
        onCancel={() => setStaffDeleteVisible(false)}
      />

      <Text style={textStyles.headingLarge}>Category administration</Text>
      {categoryLoading ? <LoadingIndicator label="Loading categories..." /> : null}
      {categoryError ? <Text style={styles.errorText}>{categoryError}</Text> : null}
      {connectivityState !== 'connected' ? (
        <Text style={styles.errorText}>Category changes are unavailable while offline.</Text>
      ) : null}

      <AppCard style={styles.formCard}>
        <Text style={textStyles.subHeading}>
          {selectedCategory ? `Edit ${selectedCategory.name}` : 'Create category'}
        </Text>
        {selectedCategory ? (
          <Text style={styles.detailText}>
            {selectedCategory.description?.trim()
              ? selectedCategory.description
              : 'No description'}
          </Text>
        ) : null}
        <AppTextInput
          label="Category name"
          value={categoryName}
          onChangeText={setCategoryName}
          error={categoryFieldErrors.name}
        />
        <AppTextInput
          label="Description"
          value={categoryDescription}
          onChangeText={setCategoryDescription}
          placeholder="Optional description"
          multiline
          error={categoryFieldErrors.description}
        />
        <View style={styles.actions}>
          <AppButton
            label={categorySaving ? 'Saving...' : selectedCategory ? 'Replace category' : 'Create category'}
            disabled={categorySaving || connectivityState !== 'connected'}
            onPress={() => void saveCategory()}
            style={styles.actionButton}
          />
          {selectedCategory ? (
            <>
              <AppButton
                label="Partial update"
                variant="secondary"
                disabled={categorySaving || connectivityState !== 'connected'}
                onPress={() => void patchSelectedCategory()}
                style={styles.actionButton}
              />
              <AppButton
                label="Delete"
                variant="secondary"
                disabled={categorySaving || connectivityState !== 'connected'}
                onPress={() => setCategoryDeleteVisible(true)}
                style={styles.actionButton}
              />
              <AppButton
                label="Cancel edit"
                variant="secondary"
                onPress={resetCategoryForm}
                style={styles.actionButton}
              />
            </>
          ) : null}
        </View>
      </AppCard>

      <View style={styles.list}>
        {categories.map((category) => (
          <AppCard key={category.id}>
            <Text style={textStyles.subHeading}>{category.name}</Text>
            <Text style={styles.detailText}>{category.description?.trim() || 'No description'}</Text>
            <AppButton
              label="View and edit"
              variant={selectedCategory?.id === category.id ? 'primary' : 'secondary'}
              onPress={() => void selectCategory(category)}
              disabled={categorySaving || connectivityState !== 'connected'}
            />
          </AppCard>
        ))}
      </View>
      {categoryPagination.totalPages > 1 ? (
        <View style={styles.paginationRow}>
          <AppButton
            label="Previous"
            variant="secondary"
            disabled={categoryLoading || categoryPage <= 1}
            onPress={() => void loadCategories(categoryPage - 1)}
            style={styles.actionButton}
          />
          <Text style={styles.paginationText}>
            Page {categoryPagination.page} of {categoryPagination.totalPages}
          </Text>
          <AppButton
            label="Next"
            variant="secondary"
            disabled={categoryLoading || categoryPage >= categoryPagination.totalPages}
            onPress={() => void loadCategories(categoryPage + 1)}
            style={styles.actionButton}
          />
        </View>
      ) : null}

      <ConfirmationDialog
        visible={categoryDeleteVisible}
        title="Delete category"
        message={selectedCategory
          ? `Delete ${selectedCategory.name}? This cannot be undone.`
          : 'Delete this category?'}
        confirmLabel="Delete"
        onConfirm={() => void confirmCategoryDelete()}
        onCancel={() => setCategoryDeleteVisible(false)}
      />

      <Text style={textStyles.headingLarge}>Menu item administration</Text>
      {menuLoading ? <LoadingIndicator label="Loading menu items..." /> : null}
      {menuError ? <Text style={styles.errorText}>{menuError}</Text> : null}
      {connectivityState !== 'connected' ? (
        <Text style={styles.errorText}>Menu item changes are unavailable while offline.</Text>
      ) : null}

      <AppCard style={styles.formCard}>
        <Text style={textStyles.subHeading}>
          {selectedMenuItem ? `Edit ${selectedMenuItem.name}` : 'Create menu item'}
        </Text>
        {selectedMenuItem ? (
          <View style={styles.menuDetail}>
            <Text style={styles.detailText}>ID: {selectedMenuItem.id}</Text>
            <Text style={styles.detailText}>Category ID: {selectedMenuItem.category}</Text>
            <Text style={styles.detailText}>
              Availability: {selectedMenuItem.availability ? 'Available' : 'Unavailable'}
            </Text>
          </View>
        ) : null}
        <AppTextInput
          label="Name"
          value={menuName}
          onChangeText={setMenuName}
          error={menuFieldErrors.name}
        />
        <AppTextInput
          label="Description"
          value={menuDescription}
          onChangeText={setMenuDescription}
          placeholder="Optional description"
          multiline
          error={menuFieldErrors.description}
        />
        <AppTextInput
          label="Price"
          value={menuPrice}
          onChangeText={setMenuPrice}
          keyboardType="decimal-pad"
          placeholder="0.00"
          error={menuFieldErrors.price}
        />
        <AppTextInput
          label="Category ID"
          value={menuCategory}
          onChangeText={setMenuCategory}
          placeholder="24-character category ID"
          autoCapitalize="none"
          error={menuFieldErrors.category}
        />
        {menuCategories.length ? (
          <View style={styles.categoryChoices}>
            {menuCategories.map((category) => (
              <AppButton
                key={category.id}
                label={category.name}
                variant={menuCategory === category.id ? 'primary' : 'secondary'}
                onPress={() => setMenuCategory(category.id)}
                style={styles.categoryChoice}
              />
            ))}
          </View>
        ) : null}
        <AppTextInput
          label="Photo URL"
          value={menuPhotoUrl}
          onChangeText={setMenuPhotoUrl}
          placeholder="Optional image URL"
          autoCapitalize="none"
          keyboardType="url"
          error={menuFieldErrors.photoUrl}
        />
        <AppTextInput
          label="Allergen tags"
          value={menuAllergenTags}
          onChangeText={setMenuAllergenTags}
          placeholder="Comma-separated tags"
        />
        <AppTextInput
          label="Allergen notes"
          value={menuAllergenNotes}
          onChangeText={setMenuAllergenNotes}
          placeholder="Optional allergen notes"
          multiline
        />
        <AppTextInput
          label="Dietary requirement tags"
          value={menuDietaryTags}
          onChangeText={setMenuDietaryTags}
          placeholder="Comma-separated tags"
        />
        <AppTextInput
          label="Dietary requirement notes"
          value={menuDietaryNotes}
          onChangeText={setMenuDietaryNotes}
          placeholder="Optional dietary notes"
          multiline
        />
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Availability</Text>
          <StatusBadge
            label={menuAvailability ? 'Available' : 'Unavailable'}
            tone={menuAvailability ? 'success' : 'danger'}
          />
        </View>
        <AppButton
          label={`Set ${menuAvailability ? 'Unavailable' : 'Available'}`}
          variant="secondary"
          onPress={() => setMenuAvailability((current) => !current)}
        />
        <View style={styles.actions}>
          <AppButton
            label={menuSaving ? 'Saving...' : selectedMenuItem ? 'Replace menu item' : 'Create menu item'}
            disabled={menuSaving || connectivityState !== 'connected'}
            onPress={() => void saveMenuItem()}
            style={styles.actionButton}
          />
          {selectedMenuItem ? (
            <>
              <AppButton
                label="Partial update"
                variant="secondary"
                disabled={menuSaving || connectivityState !== 'connected'}
                onPress={() => void patchSelectedMenuItem()}
                style={styles.actionButton}
              />
              <AppButton
                label="Delete"
                variant="secondary"
                disabled={menuSaving || connectivityState !== 'connected'}
                onPress={() => setMenuDeleteVisible(true)}
                style={styles.actionButton}
              />
              <AppButton
                label="Cancel edit"
                variant="secondary"
                onPress={resetMenuForm}
                style={styles.actionButton}
              />
            </>
          ) : null}
        </View>
      </AppCard>

      <View style={styles.list}>
        {menuItems.map((menuItem) => {
          const categoryName = menuCategories.find((category) => category.id === menuItem.category)?.name;
          return (
            <AppCard key={menuItem.id}>
              <Text style={textStyles.subHeading}>{menuItem.name}</Text>
              <Text style={styles.detailText}>ID: {menuItem.id}</Text>
              <Text style={styles.detailText}>Category: {categoryName ?? menuItem.category}</Text>
              <Text style={styles.detailText}>Price: ${menuItem.price.toFixed(2)}</Text>
              <Text style={styles.detailText}>
                Allergens: {menuItem.allergens.tags?.join(', ') || 'None'}
              </Text>
              <Text style={styles.detailText}>
                Dietary: {menuItem.dietaryRequirements.tags?.join(', ') || 'None'}
              </Text>
              <StatusBadge
                label={menuItem.availability ? 'Available' : 'Unavailable'}
                tone={menuItem.availability ? 'success' : 'danger'}
              />
              <AppButton
                label="View and edit"
                variant={selectedMenuItem?.id === menuItem.id ? 'primary' : 'secondary'}
                onPress={() => void selectMenuItem(menuItem)}
                disabled={menuSaving || connectivityState !== 'connected'}
              />
            </AppCard>
          );
        })}
      </View>
      {menuPagination.totalPages > 1 ? (
        <View style={styles.paginationRow}>
          <AppButton
            label="Previous"
            variant="secondary"
            disabled={menuLoading || menuPage <= 1}
            onPress={() => void loadMenuItems(menuPage - 1)}
            style={styles.actionButton}
          />
          <Text style={styles.paginationText}>
            Page {menuPagination.page} of {menuPagination.totalPages}
          </Text>
          <AppButton
            label="Next"
            variant="secondary"
            disabled={menuLoading || menuPage >= menuPagination.totalPages}
            onPress={() => void loadMenuItems(menuPage + 1)}
            style={styles.actionButton}
          />
        </View>
      ) : null}

      <ConfirmationDialog
        visible={menuDeleteVisible}
        title="Delete menu item"
        message={selectedMenuItem
          ? `Delete ${selectedMenuItem.name}? This cannot be undone.`
          : 'Delete this menu item?'}
        confirmLabel="Delete"
        onConfirm={() => void confirmMenuDelete()}
        onCancel={() => setMenuDeleteVisible(false)}
      />

      <Text style={textStyles.headingLarge}>Table administration</Text>
      {loading ? <LoadingIndicator label="Loading tables..." /> : null}
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
      {connectivityState !== 'connected' ? (
        <Text style={styles.errorText}>Table changes are unavailable while offline.</Text>
      ) : null}

      <AppCard style={styles.formCard}>
        <Text style={textStyles.subHeading}>{selected ? `Edit Table ${selected.tableNumber}` : 'Create table'}</Text>
        <AppTextInput
          label="Table number"
          value={tableNumber}
          onChangeText={setTableNumber}
          keyboardType="number-pad"
          error={fieldErrors.tableNumber}
        />
        <AppTextInput
          label="Section"
          value={section}
          onChangeText={setSection}
          error={fieldErrors.section}
        />
        <AppTextInput
          label="Capacity"
          value={capacity}
          onChangeText={setCapacity}
          keyboardType="number-pad"
          error={fieldErrors.capacity}
        />
        <View style={styles.statusRow}>
          <Text style={styles.statusLabel}>Status</Text>
          <StatusBadge label={status} />
        </View>
        <AppButton label={`Change status: ${status}`} variant="secondary" onPress={cycleStatus} />
        <View style={styles.actions}>
          <AppButton
            label={saving ? 'Saving...' : selected ? 'Replace table' : 'Create table'}
            disabled={saving || connectivityState !== 'connected'}
            onPress={() => void saveTable()}
            style={styles.actionButton}
          />
          {selected ? (
            <>
              <AppButton
                label="Partial update"
                variant="secondary"
                disabled={saving || connectivityState !== 'connected'}
                onPress={() => void updateStatus()}
                style={styles.actionButton}
              />
              <AppButton
                label="Delete"
                variant="secondary"
                disabled={saving || connectivityState !== 'connected'}
                onPress={() => setDeleteVisible(true)}
                style={styles.actionButton}
              />
            </>
          ) : null}
          {selected ? (
            <AppButton
              label="Cancel edit"
              variant="secondary"
              onPress={resetForm}
              style={styles.actionButton}
            />
          ) : null}
        </View>
      </AppCard>

      <View style={styles.list}>
        {tables.map((table) => (
          <AppButton
            key={table.id}
            label={`Table ${table.tableNumber} - ${table.section} (${table.status})`}
            variant={selected?.id === table.id ? 'primary' : 'secondary'}
            onPress={() => selectTable(table)}
          />
        ))}
      </View>

      <ConfirmationDialog
        visible={deleteVisible}
        title="Delete table"
        message={selected
          ? `Delete Table ${selected.tableNumber}? This cannot be undone.`
          : 'Delete this table?'}
        confirmLabel="Delete"
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteVisible(false)}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { padding: theme.spacing.xl, gap: theme.spacing.md },
  formCard: { gap: theme.spacing.md },
  detailText: { color: colors.textMuted, fontFamily: theme.fonts.regular, fontSize: 13 },
  menuDetail: { gap: theme.spacing.xs },
  categoryChoices: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  categoryChoice: { flexGrow: 1, minWidth: 140 },
  paginationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: theme.spacing.sm,
  },
  paginationText: { color: colors.textMuted, fontFamily: theme.fonts.bold, fontSize: 13 },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm },
  statusLabel: { color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 13 },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
  actionButton: { flexGrow: 1, minWidth: 180 },
  list: { gap: theme.spacing.sm },
  errorText: { color: colors.danger, fontFamily: theme.fonts.bold, fontSize: 13 },
});
