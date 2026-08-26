import { StackNavigationProp } from '@react-navigation/stack';

export type RootStackParamList = {
  Login: undefined;
  MainDrawer: undefined;
  Hub: undefined;
  HistoryStack: undefined;
  SettingsStack: undefined;
  Notifications: undefined;
  Statistics: undefined;
  Phase1Assignments: undefined;
  Phase2Assignments: undefined;
  ReviewPhase1: { paperId?: string } | undefined;
  ReviewPhase2: { paperId?: string } | undefined;
  Success: undefined;
};

export type RootStackNavigationProp = StackNavigationProp<RootStackParamList>;
