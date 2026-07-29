import { useColorScheme } from 'react-native';
import { lightTheme, darkTheme } from '@/constants/theme';

export const useTheme = () => {
  const colorScheme = useColorScheme(); // 'light' | 'dark'
  return colorScheme === 'dark' ? darkTheme : lightTheme;
};
