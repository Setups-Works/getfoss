export interface ActionButtonProps {
  label: string;
  onPress: () => void;
  /** the screen's main action */
  primary?: boolean;
}
