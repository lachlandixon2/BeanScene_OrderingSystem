import { useEffect, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';

import { AppButton } from '../../../components/ui/AppButton';
import { AppCard } from '../../../components/ui/AppCard';
import { LoadingIndicator } from '../../../components/ui/LoadingIndicator';
import { RetryableError } from '../../../components/ui/RetryableError';
import { StatusBadge } from '../../../components/ui/StatusBadge';
import { MenuPhoto } from '../../../components/menu/MenuPhoto';
import { useConnectivity } from '../../../connectivity/ConnectivityProvider';
import { useMenu } from '../../../menu/MenuProvider';
import { useOrderDraft } from '../../../orders/OrderProvider';
import { getMenuItem } from '../../../services/api/menu';
import { MenuItem } from '../../../types/api';
import { colors } from '../../../theme/colors';
import { textStyles, theme } from '../../../theme/theme';

export default function MenuItemDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { snapshot } = useMenu();
  const { state: connectivityState } = useConnectivity();
  const { items, addItem, removeItem, setQuantity } = useOrderDraft();
  const cachedItem = snapshot?.menuItems.find((item) => item.id === id) ?? null;
  const [item, setItem] = useState<MenuItem | null>(cachedItem);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    if (connectivityState !== 'connected') return;

    let cancelled = false;
    void Promise.resolve()
      .then(() => {
        if (cancelled) throw new Error('cancelled');
        setLoading(true);
        setError(null);
        return getMenuItem(id);
      })
      .then((liveItem) => {
        if (!cancelled) setItem(liveItem);
      })
      .catch((caught) => {
        if (!cancelled) {
          setError(caught instanceof Error ? caught.message : 'Unable to load menu item.');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, connectivityState, cachedItem]);

  if (!item) {
    return (
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>
        {loading ? <LoadingIndicator label="Loading menu item..." /> : null}
        {error ? (
          <RetryableError
            message={error}
            onRetry={() => {
              if (id && connectivityState === 'connected') {
                setLoading(true);
                setError(null);
                void getMenuItem(id)
                  .then(setItem)
                  .catch((caught) => setError(caught instanceof Error ? caught.message : 'Unable to load menu item.'))
                  .finally(() => setLoading(false));
              }
            }}
            disabled={loading || connectivityState !== 'connected'}
          />
        ) : null}
        <AppCard>
          <Text style={textStyles.subHeading}>Menu item unavailable</Text>
          <Text style={textStyles.bodyLarge}>This item is not in the cached menu.</Text>
        </AppCard>
        <AppButton label="Back to menu" onPress={() => router.back()} variant="secondary" />
      </ScrollView>
    );
  }

  const categoryName = snapshot?.categories.find((category) => category.id === item.category)?.name;
  const draftItem = items.find((entry) => entry.menuItem.id === item.id);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <MenuPhoto photoUrl={item.photoUrl} name={item.name} large />
      <AppCard style={styles.details}>
        <Text style={textStyles.headingLarge}>{item.name}</Text>
        {categoryName ? <Text style={styles.categoryText}>{categoryName}</Text> : null}
        <Text style={textStyles.heading}>${item.price.toFixed(2)}</Text>
        <StatusBadge
          label={item.availability ? 'Available' : 'Unavailable'}
          tone={item.availability ? 'success' : 'danger'}
        />
        {item.description ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text style={textStyles.bodyLarge}>{item.description}</Text>
          </View>
        ) : null}
        {item.dietaryRequirements.tags?.length ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Dietary requirements</Text>
            <Text style={textStyles.bodyLarge}>{item.dietaryRequirements.tags.join(', ')}</Text>
            {item.dietaryRequirements.notes ? (
              <Text style={textStyles.body}>{item.dietaryRequirements.notes}</Text>
            ) : null}
          </View>
        ) : null}
        {item.allergens.tags?.length ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Allergens</Text>
            <Text style={textStyles.bodyLarge}>{item.allergens.tags.join(', ')}</Text>
            {item.allergens.notes ? (
              <Text style={textStyles.body}>{item.allergens.notes}</Text>
            ) : null}
          </View>
        ) : null}
        {!item.availability ? (
          <Text style={styles.errorText}>This item cannot be added to an order because it is unavailable.</Text>
        ) : null}
        {loading ? <LoadingIndicator label="Refreshing menu item..." /> : null}
        {error ? <Text style={styles.errorText}>{error}</Text> : null}
      </AppCard>
      {item.availability ? (
        <AppCard style={styles.orderControls}>
          <Text style={textStyles.subHeading}>Order quantity</Text>
          <View style={styles.quantityRow}>
            <AppButton
              label="Decrease quantity"
              variant="secondary"
              disabled={!draftItem || draftItem.quantity <= 1}
              onPress={() => draftItem && setQuantity(item.id, draftItem.quantity - 1)}
              style={styles.quantityButton}
            />
            <Text style={styles.quantityValue}>{draftItem?.quantity ?? 1}</Text>
            <AppButton
              label="Increase quantity"
              variant="secondary"
              onPress={() => draftItem
                ? setQuantity(item.id, draftItem.quantity + 1)
                : addItem(item)}
              style={styles.quantityButton}
            />
          </View>
          {draftItem ? (
            <View style={styles.orderActions}>
              <AppButton
                label="Remove from order"
                variant="secondary"
                onPress={() => removeItem(item.id)}
              />
              <AppButton
                label="Review order"
                onPress={() => router.push('/(app)/order')}
              />
            </View>
          ) : (
            <AppButton label="Add to order" onPress={() => addItem(item)} />
          )}
        </AppCard>
      ) : null}
      <AppButton label="Back to menu" onPress={() => router.back()} variant="secondary" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.surface },
  content: { gap: theme.spacing.md, padding: theme.spacing.xl },
  details: { gap: theme.spacing.md },
  categoryText: { color: colors.textMuted, fontFamily: theme.fonts.regular, fontSize: 16 },
  section: { gap: theme.spacing.xs },
  sectionTitle: { color: colors.beanMidBlue, fontFamily: theme.fonts.bold, fontSize: 16 },
  errorText: { color: colors.danger, fontFamily: theme.fonts.bold, fontSize: 13 },
  orderControls: { gap: theme.spacing.md },
  quantityRow: { flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md },
  quantityButton: { flex: 1 },
  quantityValue: {
    minWidth: 40,
    textAlign: 'center',
    color: colors.beanDarkBlue,
    fontFamily: theme.fonts.bold,
    fontSize: 20,
  },
  orderActions: { flexDirection: 'row', flexWrap: 'wrap', gap: theme.spacing.sm },
});
