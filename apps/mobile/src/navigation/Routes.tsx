import React from 'react';
import { createStackNavigator } from '@react-navigation/stack';
import navigationStrings from '../constants/navigationStrings';
import Home from '../screens/Home/Home';
import { calm } from '../theme/calmColors';

export type RootStackParamList = {
  [navigationStrings.HOME]: undefined;
};

const Stack = createStackNavigator<RootStackParamList>();

export default function Routes() {
  return (
    <Stack.Navigator
      initialRouteName={navigationStrings.HOME}
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: calm.navHeader },
        headerTintColor: '#f4f8f6',
        headerTitleStyle: {
          fontWeight: '600',
          fontSize: 17,
          letterSpacing: 0.3,
        },
        headerShadowVisible: false,
      }}>
      <Stack.Screen
        name={navigationStrings.HOME}
        component={Home}
        options={{ title: 'Voice Reminder' }}
      />
    </Stack.Navigator>
  );
}