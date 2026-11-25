import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import navigationStrings from '../constants/navigationStrings';
import Home from '../screens/Home/Home';

export type RootStackParamList = {
  [navigationStrings.HOME]: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

export default function Routes() {
  return (
    <Stack.Navigator
      initialRouteName={navigationStrings.HOME}
      screenOptions={{ headerShown: true }}>
      <Stack.Screen
        name={navigationStrings.HOME}
        component={Home}
        options={{ title: 'Voice Reminders' }}
      />
    </Stack.Navigator>
  );
}