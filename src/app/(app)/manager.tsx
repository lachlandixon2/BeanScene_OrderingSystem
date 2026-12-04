import { useCallback, useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Redirect } from 'expo-router';

import { useAuth } from '../../auth/AuthProvider';
import { AppCard } from '../../components/ui/AppCard';
import { AppButton } from '../../components/ui/AppButton';
import { AppTextInput } from '../../components/ui/AppTextInput';
import { ConfirmationDialog } from '../../components/ui/ConfirmationDialog';
import { LoadingIndicator } from '../../components/ui/LoadingIndicator';
import { StatusBadge } from '../../components/ui/StatusBadge';
import { useConnectivity } from '../../connectivity/ConnectivityProvider';
import { ApiError } from '../../services/api/errors';
import {
  createTable,
  deleteTable,
  listTables,
  patchTable,
  replaceTable,
} from '../../services/api/tables';
import {
  createCategory,
  deleteCategory,
  getCategory,
  listCategories,
  patchCategory,
  replaceCategory,
} from '../../services/api/categories';
import { Category, Pagination, Table, TableStatus } from '../../types/api';
import { colors } from '../../theme/colors';
import { textStyles, theme } from '../../theme/theme';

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
