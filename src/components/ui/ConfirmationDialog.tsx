import { Modal, StyleSheet, Text, View } from 'react-native';
import { colors } from '../../theme/colors';
import { theme } from '../../theme/theme';
import { AppButton } from './AppButton';

type ConfirmationDialogProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  confirmBusy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

export function ConfirmationDialog({
  visible,
  title,
  message,
  confirmLabel,
  confirmBusy = false,
  onConfirm,
  onCancel,
}: ConfirmationDialogProps) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={styles.backdrop}>
        <View style={styles.dialog} accessibilityViewIsModal>
          <Text style={styles.title}>{title}</Text>
          <Text style={styles.message}>{message}</Text>
          <View style={styles.actions}>
            <AppButton label="Cancel" variant="secondary" onPress={onCancel} style={styles.button} />
            <AppButton
              label={confirmBusy ? `${confirmLabel}ing...` : confirmLabel}
              onPress={onConfirm}
              busy={confirmBusy}
              style={styles.button}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(8,57,68,0.55)', alignItems: 'center', justifyContent: 'center', padding: theme.spacing.xl },
  dialog: { width: '100%', maxWidth: 480, backgroundColor: colors.white, borderRadius: theme.radii.lg, padding: theme.spacing.xl, gap: theme.spacing.lg },
  title: { color: colors.beanDarkBlue, fontFamily: theme.fonts.bold, fontSize: 20 },
  message: { color: colors.textMuted, fontFamily: theme.fonts.regular, fontSize: 13 },
  actions: { flexDirection: 'row', gap: theme.spacing.md },
  button: { flex: 1 },
});
