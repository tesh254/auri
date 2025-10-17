# Font

_A library that allows loading fonts at runtime and using them in React Native components._

Available on platforms android, ios, tvos, web

`expo-font` allows loading fonts from the web and using them in React Native components. See more detailed usage information in the [Fonts](https://docs.expo.dev/develop/user-interface/fonts/) guide.

## Installation

```bash
$ npx expo install expo-font
```

If you are installing this in an existing React Native app, make sure to install `expo` in your project.

## Configuration in app config

There are two ways to add fonts to your app: using the `expo-font` config plugin (recommended) or loading them at runtime.

The plugin allows you to embed font files at build time which is more efficient than [`useFonts`](#usefontsmap) or [`loadAsync`](#loadasyncfontfamilyorfontmap-source). After you set up the config plugin and run [prebuild](https://docs.expo.dev/workflow/continuous-native-generation/#usage), you can render custom fonts right away. The plugin can be configured in different ways, see the [Fonts](https://docs.expo.dev/develop/user-interface/fonts/#with-expo-font-config-plugin) guide on how to use it.

```json app.json
{
  "expo": {
    "plugins": [
      [
        "expo-font",
        {
          /* @info The path to the font file is relative to the project's root. */
          "fonts": ["./path/to/file.ttf"],
          /* @end */
          "android": {
            "fonts": [
              {
                "fontFamily": "Source Serif 4",
                "fontDefinitions": [
                  {
                    "path": "./path/to/SourceSerif4-ExtraBold.ttf",
                    "weight": 800
                  }
                ]
              }
            ]
          }
        }
      ]
    ]
  }
}
```

### Configurable properties
| Name | Default | Description |
| --- | --- | --- |
| `fonts` | `[]` | An array of font definitions to link to the native project. The paths should be relative to the project root. On Android, the file name becomes the font family name. On iOS, the font family name is always taken directly from the font file and may not be the same as the file name &mdash; follow the [naming advice](https://docs.expo.dev/develop/user-interface/fonts/#how-to-determine-which-font-family-name-to-use) or use [`getLoadedFonts`](#getloadedfonts) to see what fonts are available. |
| `android` | `[]` | An array of font definitions to link to the native project on Android. Use the object syntax to embed [xml fonts](https://developer.android.com/develop/ui/views/text-and-emoji/fonts-in-xml) with custom family name. |
| `ios` | `[]` | An array of font file paths to link to the native project on iOS. The font family name is taken directly from the font file. |

<ConfigReactNative>

- **Android:** Copy font files to **android/app/src/main/assets/fonts**.
- **iOS**: See [Adding a Custom Font to Your App](https://developer.apple.com/documentation/uikit/adding-a-custom-font-to-your-app) in the Apple Developer documentation.

</ConfigReactNative>

## Usage

If you don't want to use the [config plugin](#configuration-in-app-config), you can load a font at runtime with the `useFonts` hook, as shown in the snippet:

```tsx
/* @info Import useFonts hook from 'expo-font'. */ import { useFonts } from 'expo-font'; /* @end */
/* @info Also, import SplashScreen so that when the fonts are not loaded, we can continue to show SplashScreen. */ import * as SplashScreen from 'expo-splash-screen'; /* @end */
import { useEffect } from 'react';
import { Text, View, StyleSheet } from 'react-native';

/* @info This prevents SplashScreen from auto hiding while the fonts are loaded. */
SplashScreen.preventAutoHideAsync();
/* @end */

export default function App() {
  // Use `useFonts` only if you can't use the config plugin.
  const [loaded, error] = useFonts({
    'Inter-Black': require('./assets/fonts/Inter-Black.otf'),
  });

  useEffect(() => {
    if (loaded || error) {
      /* @info After the custom fonts have loaded, we can hide the splash screen and display the app screen. */
      SplashScreen.hideAsync();
      /* @end */
    }
  }, [loaded, error]);

  if (!loaded && !error) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={{ fontFamily: 'Inter-Black', fontSize: 30 }}>Inter Black</Text>
      <Text style={{ fontSize: 30 }}>Platform Default</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
```

## API

```js
import * as Font from 'expo-font';
```

## API: expo-font

### Hooks

#### useFonts (*Function*)
Load a map of fonts at runtime with [`loadAsync`](#loadasyncfontfamilyorfontmap-source). This returns a `boolean` if the fonts are
loaded and ready to use. It also returns an error if something went wrong, to use in development.

> Note, the fonts are not "reloaded" when you dynamically change the font map.
- `useFonts(map: string | Record<string, FontSource>): [boolean, null | Error]`
  | Parameter | Type | Description |
  | --- | --- | --- |
  | `map` | string \| Record<string, FontSource> | A map of `fontFamily`s to [`FontSource`](#fontsource)s. After loading the font you can<br>use the key in the `fontFamily` style prop of a `Text` element. |
  Returns: - __loaded__ (`boolean`) - A boolean to detect if the font for `fontFamily` has finished
  loading.
  - __error__ (`Error | null`) - An error encountered when loading the fonts.

### Methods

#### getLoadedFonts (*Function*)
- `getLoadedFonts(): string[]`
  Synchronously get all the fonts that have been loaded.
  This includes fonts that were bundled at build time using the config plugin, as well as those loaded at runtime using `loadAsync`.
  Returns: Returns array of strings which you can use as `fontFamily` [style prop](https://reactnative.dev/docs/text#style).

#### isLoaded (*Function*)
- `isLoaded(fontFamily: string): boolean`
  Synchronously detect if the font for `fontFamily` has finished loading.
  | Parameter | Type | Description |
  | --- | --- | --- |
  | `fontFamily` | string | The name used to load the `FontResource`. |
  Returns: Returns `true` if the font has fully loaded.

#### isLoading (*Function*)
- `isLoading(fontFamily: string): boolean`
  Synchronously detect if the font for `fontFamily` is still being loaded.
  | Parameter | Type | Description |
  | --- | --- | --- |
  | `fontFamily` | string | The name used to load the `FontResource`. |
  Returns: Returns `true` if the font is still loading.

#### loadAsync (*Function*)
- `loadAsync(fontFamilyOrFontMap: string | Record<string, FontSource>, source?: FontSource): Promise<void>`
  An efficient method for loading fonts from static or remote resources which can then be used
  with the platform's native text elements. In the browser, this generates a `@font-face` block in
  a shared style sheet for fonts. No CSS is needed to use this method.

  > **Note**: We recommend using the [config plugin](#configuration-in-app-config) instead whenever possible.
  | Parameter | Type | Description |
  | --- | --- | --- |
  | `fontFamilyOrFontMap` | string \| Record<string, FontSource> | String or map of values that can be used as the `fontFamily` [style prop](https://reactnative.dev/docs/text#style)<br>with React Native `Text` elements. |
  | `source` *(optional)* | FontSource | The font asset that should be loaded into the `fontFamily` namespace. |
  Returns: Returns a promise that fulfils when the font has loaded. Often you may want to wrap the
  method in a `try/catch/finally` to ensure the app continues if the font fails to load.

#### renderToImageAsync (*Function*)
- `renderToImageAsync(glyphs: string, options?: RenderToImageOptions): Promise<string>`
  Creates an image with provided text.
  Available on platforms: android, ios
  | Parameter | Type | Description |
  | --- | --- | --- |
  | `glyphs` | string | Text to be exported. |
  | `options` *(optional)* | RenderToImageOptions | RenderToImageOptions. |
  Returns: Promise which fulfils with uri to image.

### Interfaces

#### RenderToImageOptions (*Interface*)
##### Properties
- `color?` (string)
  Font color
- `fontFamily?` (string)
  Font family name.
- `size?` (number)
  Size of the font.

### Types

#### FontResource (*Type*)
An object used to dictate the resource that is loaded into the provided font namespace when used
with [`loadAsync`](#loadasyncfontfamilyorfontmap-source).
| Property | Type | Description |
| --- | --- | --- |
| `default` *(optional)* | string | - |
| `display` *(optional)* | FontDisplay | Sets the [`font-display`](#fontdisplay) property for a given typeface in the browser. Available on platform: web |
| `uri` *(optional)* | string \| number | - |

#### FontSource (*Type*)
The different types of assets you can provide to the [`loadAsync()`](#loadasyncfontfamilyorfontmap-source) function.
A font source can be a URI, a module ID, or an Expo Asset.
Type: string | number | Asset | FontResource

### Enums

#### FontDisplay (*Enum*)
Sets the [font-display](https://developer.mozilla.org/en-US/docs/Web/CSS/@font-face/font-display)
for a given typeface. The default font value on web is `FontDisplay.AUTO`.
Even though setting the `fontDisplay` does nothing on native platforms, the default behavior
emulates `FontDisplay.SWAP` on flagship devices like iOS, Samsung, Pixel, etc. Default
functionality varies on One Plus devices. In the browser this value is set in the generated
`@font-face` CSS block and not as a style property meaning you cannot dynamically change this
value based on the element it's used in.
Available on platform: web
#### Members
- `AUTO` — __(Default)__ The font display strategy is defined by the user agent or platform.
This generally defaults to the text being invisible until the font is loaded.
Good for buttons or banners that require a specific treatment.
- `BLOCK` — The text will be invisible until the font has loaded. If the font fails to load then nothing
will appear - it's best to turn this off when debugging missing text.
- `FALLBACK` — Splits the behavior between `SWAP` and `BLOCK`.
There will be a [100ms timeout](https://developers.google.com/web/updates/2016/02/font-display?hl=en)
where the text with a custom font is invisible, after that the text will either swap to the
styled text or it'll show the unstyled text and continue to load the custom font. This is good
for buttons that need a custom font but should also be quickly available to screen-readers.
- `OPTIONAL` — This works almost identically to `FALLBACK`, the only difference is that the browser will
decide to load the font based on slow connection speed or critical resource demand.
- `SWAP` — Fallback text is rendered immediately with a default font while the desired font is loaded.
This is good for making the content appear to load instantly and is usually preferred.

## Error codes

| Code                | Description                                                       |
| ------------------- | ----------------------------------------------------------------- |
| ERR_FONT_API        | If the arguments passed to `loadAsync` are invalid.               |
| ERR_FONT_SOURCE     | The provided resource was of an incorrect type.                   |
| ERR_WEB_ENVIRONMENT | The browser's `document` element doesn't support injecting fonts. |
| ERR_DOWNLOAD        | Failed to download the provided resource.                         |
| ERR_FONT_FAMILY     | Invalid font family name was provided.                            |
| ERR_UNLOAD          | Attempting to unload fonts that haven't finished loading yet.     |