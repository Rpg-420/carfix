import { registerRootComponent } from 'expo';
import { I18nManager } from 'react-native';

import App from './App';

// The UI uses explicit RTL layout primitives (row-reverse, right-aligned text,
// RTL writing direction). Keep native direction stable so the layout does not
// flip a second time on devices whose system locale is RTL.
I18nManager.allowRTL(false);
I18nManager.forceRTL(false);

registerRootComponent(App);
