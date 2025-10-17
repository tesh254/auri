import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  Dimensions,
  TouchableOpacity,
  Alert,
  FlatList,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  runOnJS,
  withRepeat,
} from "react-native-reanimated";
import { Icon, Appbar, FAB } from "react-native-paper";
import { useComicContext } from "../../context/ComicContext";
import { useNavigation } from "@react-navigation/native";
import * as ScreenOrientation from "expo-screen-orientation";
import { getImageFiles } from "../services/ComicService";
import { LinearGradient } from "expo-linear-gradient";

import { SvgXml } from "react-native-svg";

const { width: screenWidth, height: screenHeight } = Dimensions.get("window");

const appLogoSvg = `
<svg width="300" height="296" viewBox="0 0 300 296" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M300 0V296H0V98.6667H100V197.333H200V98.6667H100V0H300Z" fill="#FFC400"/>
</svg>
`;

const PulsingIcon = () => {
  const opacity = useSharedValue(0);

  useEffect(() => {
    opacity.value = withRepeat(withTiming(1, { duration: 1000 }), -1, true);
  }, []);

  const animatedStyle = useAnimatedStyle(() => {
    return {
      opacity: opacity.value,
    };
  });

  const iconSvg = `
<svg width="512" height="512" viewBox="0 0 512 512" fill="none" xmlns="http://www.w3.org/2000/svg">
<rect width="512" height="512" fill="#FFC400"/>
<path d="M406 108V404H106V206.667H206V305.333H306V206.667H206V108H406Z" fill="black"/>
</svg>
`;

  return (
    <Animated.View style={animatedStyle}>
      <SvgXml xml={iconSvg} width="100" height="100" />
    </Animated.View>
  );
};

const ComicReader = ({ route }) => {
  const { comic: basicComicInfo } = route.params;
  const {
    comicDetails,
    updateReadingProgress,
    getReadingProgress,
    setCoverImage,
    toggleBookmark,
    isPageBookmarked,
  } = useComicContext();
  const comic = {
    ...basicComicInfo,
    ...(comicDetails[basicComicInfo.id] || {}),
  };
  const navigation = useNavigation();

  const [currentPage, setCurrentPage] = useState(0);
  const [preloadedImages, setPreloadedImages] = useState({});
  const [pages, setPages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [uiVisible, setUiVisible] = useState(true);

  const headerOpacity = useSharedValue(1);
  const bottomBarOpacity = useSharedValue(1);

  const translateX = useSharedValue(0);
  const scale = useSharedValue(1);
  const lastOffset = useSharedValue({ x: 0, y: 0 });
  const lastScale = useSharedValue(1);
  const translateY = useSharedValue(0);

  useEffect(() => {
    let headerTimeout;
    let bottomBarTimeout;

    if (uiVisible) {
      // Make both header and bottom bar disappear at the same time
      headerTimeout = setTimeout(() => {
        headerOpacity.value = withTiming(0);
      }, 5000);

      bottomBarTimeout = setTimeout(() => {
        bottomBarOpacity.value = withTiming(0);
      }, 5000); // Changed from 10000 to 5000 to match header
    } else {
      headerOpacity.value = withTiming(1);
      bottomBarOpacity.value = withTiming(1);
    }

    return () => {
      clearTimeout(headerTimeout);
      clearTimeout(bottomBarTimeout);
    };
  }, [uiVisible]);

  useEffect(() => {
    loadComicPages();
    loadReadingProgress();

    // Set initial orientation
    ScreenOrientation.unlockAsync();

    return () => {
      // Clean up when component unmounts
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT);
    };
  }, [comic]);

  // Preload images around current page
  useEffect(() => {
    if (pages.length > 0) {
      const preloadRange = 5; // Preload 5 images before and after current page
      const start = Math.max(0, currentPage - preloadRange);
      const end = Math.min(pages.length - 1, currentPage + preloadRange);

      // Preload images in the range
      for (let i = start; i <= end; i++) {
        if (!preloadedImages[pages[i].uri]) {
          // Use React Native's Image.prefetch to preload
          Image.prefetch(pages[i].uri)
            .then(() => {
              setPreloadedImages((prev) => ({
                ...prev,
                [pages[i].uri]: true,
              }));
            })
            .catch(() => {
              setPreloadedImages((prev) => ({
                ...prev,
                [pages[i].uri]: "error", // Mark as error state
              }));
            });
        }
      }
    }
  }, [currentPage, pages]);

  // Load comic pages
  const loadComicPages = async () => {
    try {
      setIsLoading(true);

      if (comic.pages && comic.pages.length > 0) {
        setPages(comic.pages);
      } else if (comic.extractedDir) {
        // If pages are not in the comic object, try to load them from the extracted directory
        const imageFiles = await getImageFiles(comic.extractedDir);
        const pagesFromDir = imageFiles.map((file, index) => ({
          id: `${comic.id}_page_${index}`,
          uri: file.uri,
          fileName: file.name,
        }));
        setPages(pagesFromDir);
      }
    } catch (error) {
      console.error("Error loading comic:", error);
      Alert.alert("Error", "Failed to load comic pages");
    } finally {
      setIsLoading(false);
    }
  };

  // Load reading progress for this comic
  const loadReadingProgress = () => {
    const progress = getReadingProgress(comic.id);
    if (progress > 0 && pages.length > 0) {
      const pageAtProgress = Math.floor((progress / 100) * pages.length);
      setCurrentPage(pageAtProgress);
    }
  };

  // Handle page change and save progress
  const handlePageChange = (newPage) => {
    if (newPage >= 0 && newPage < pages.length) {
      setCurrentPage(newPage);
      
      // Calculate progress percentage
      const progress = (newPage / (pages.length - 1)) * 100;
      updateReadingProgress(comic.id, progress);
    }
  };

  const onSwipe = (direction) => {
    if (direction === "left") {
      if (currentPage < pages.length - 1) {
        handlePageChange(currentPage + 1);
      }
    } else {
      if (currentPage > 0) {
        handlePageChange(currentPage - 1);
      }
    }
  };

  // Navigate to next page
  const goToNextPage = () => {
    if (currentPage < pages.length - 1) {
      handlePageChange(currentPage + 1);
    } else {
      Alert.alert("End of Comic", "You have reached the end of this comic!");
    }
  };

  // Navigate to previous page
  const goToPrevPage = () => {
    if (currentPage > 0) {
      handlePageChange(currentPage - 1);
    }
  };

  // Handle swipe gesture for page navigation
  const panGesture = Gesture.Pan()
    .onBegin(() => {
      "worklet";
    })
    .onUpdate((event) => {
      "worklet";
      if (scale.value === 1) {
        // Only allow horizontal movement when not zoomed in
        translateX.value = lastOffset.value.x + event.translationX;
      } else {
        // When zoomed, allow panning in both directions
        translateX.value = lastOffset.value.x + event.translationX;
        translateY.value = lastOffset.value.y + event.translationY;
      }
    })
    .onEnd(() => {
      "worklet";
      if (scale.value === 1) {
        // Handle page turn based on horizontal movement
        if (Math.abs(translateX.value) > screenWidth * 0.2) {
          const direction = translateX.value < 0 ? "left" : "right";
          // Reset position immediately after triggering page change
          translateX.value = 0;
          lastOffset.value = { x: 0, y: 0 };
          runOnJS(onSwipe)(direction);
        } else {
          // If not enough movement, return to original position with animation
          translateX.value = withSpring(0, { damping: 20, stiffness: 100 });
          lastOffset.value = { x: 0, y: 0 };
        }
      } else {
        // When zoomed, just reset to current position after panning
        lastOffset.value = { x: translateX.value, y: translateY.value };
      }
    });

  const pinchGesture = Gesture.Pinch()
    .onUpdate((event) => {
      "worklet";
      scale.value = Math.max(1, Math.min(event.scale * lastScale.value, 3));
    })
    .onEnd(() => {
      "worklet";
      lastScale.value = scale.value;
    });

  const animatedStyle = useAnimatedStyle(() => {
    return {
      transform: [
        { translateX: translateX.value },
        { translateY: translateY.value },
        { scale: scale.value },
      ],
    };
  });

  const headerAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: headerOpacity.value,
    };
  });

  const bottomBarAnimatedStyle = useAnimatedStyle(() => {
    return {
      opacity: bottomBarOpacity.value,
    };
  });

  // Calculate progress percentage
  const progressPercentage =
    pages.length > 0 ? Math.round((currentPage / (pages.length - 1)) * 100) : 0;

  if (isLoading || pages.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <PulsingIcon />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* App Logo - Always visible */}
      <View style={styles.logoContainer}>
        <SvgXml xml={appLogoSvg} width={50} height={50} />
      </View>
      {/* Back Button */}
      <Animated.View style={[styles.backButtonContainer, headerAnimatedStyle]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon source="arrow-left" size={24} color="#450693" />
        </TouchableOpacity>
      </Animated.View>

      {/* Comic Page Display */}
      <View style={styles.pageContainer}>
        <LinearGradient
          colors={[
            "#FFC400",
            "rgba(255,196,0,0)",
            "rgba(255,196,0,0)",
            "#FFC400",
          ]}
          style={styles.gradient}
        />
        <GestureDetector
          gesture={Gesture.Simultaneous(panGesture, pinchGesture)}
        >
          <Animated.View
            style={[styles.pageContentContainer, animatedStyle]}
            renderToHardwareTextureAndroid={true}
            shouldRasterizeIOS={true}
            removeClippedSubviews={false}
          >
            <Image
              source={{ uri: pages[currentPage]?.uri }}
              style={[styles.pageImage, { overflow: "visible" }]}
              resizeMode="contain"
              onError={(error) => console.log("Image load error:", error)}
              onLoad={() => {}}
            />
          </Animated.View>
        </GestureDetector>
      </View>

      <TouchableOpacity
        style={StyleSheet.absoluteFill}
        onPress={() => setUiVisible(!uiVisible)}
      />

      <Animated.View style={[styles.bottomBar, bottomBarAnimatedStyle]}>
        <View style={styles.squircleRectangle}>
          <TouchableOpacity onPress={goToPrevPage} disabled={currentPage === 0}>
            <Icon source="chevron-left" size={32} color="black" />
          </TouchableOpacity>

          <Text style={[styles.pageCounter, { color: "black" }]}>
            {currentPage + 1} / {pages.length}
          </Text>

          <TouchableOpacity
            onPress={goToNextPage}
            disabled={currentPage === pages.length - 1}
          >
            <Icon source="chevron-right" size={32} color="black" />
          </TouchableOpacity>
        </View>

        <View style={styles.squircle}>
          <TouchableOpacity
            onPress={() => {
              if (pages[currentPage]) {
                setCoverImage(comic.id, pages[currentPage].uri);
                Alert.alert(
                  "Cover Image Set",
                  "This page is now the cover for your comic."
                );
              }
            }}
          >
            <Icon
              source={
                comic.coverImage === pages[currentPage]?.uri
                  ? "check"
                  : "image-plus"
              }
              size={24}
              color="black"
            />
          </TouchableOpacity>
        </View>

        <View
          style={[
            styles.squircle,
            {
              backgroundColor: isPageBookmarked(comic.id, currentPage)
                ? "#FFC400"
                : "white",
            },
          ]}
        >
          <TouchableOpacity
            onPress={() => toggleBookmark(comic.id, currentPage)}
          >
            <Icon
              source={
                isPageBookmarked(comic.id, currentPage)
                  ? "bookmark"
                  : "bookmark-outline"
              }
              size={24}
              color={
                isPageBookmarked(comic.id, currentPage) ? "#450693" : "black"
              }
            />
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* Floating Action Button to set cover image - HIDDEN as requested */}
      {/* {uiVisible && (
        <FAB
          style={styles.fab}
          icon="image-plus"
          onPress={() => {
            if (pages[currentPage]) {
              setCoverImage(comic.id, pages[currentPage].uri);
              Alert.alert('Cover Image Set', 'This page is now the cover for your comic.');
            }
          }}
        />
      )} */}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#450693",
  },
  logoContainer: {
    position: "absolute",
    top: 50, // Same as back button
    left: "50%",
    marginLeft: -25, // Center the logo (assuming 50px width)
    zIndex: 10,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFC400",
  },
  topBar: {
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  pageContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#450693", // Changed background to match requested color
  },
  gradient: {
    ...StyleSheet.absoluteFillObject,
  },
  nightMode: {
    backgroundColor: "#222",
  },
  pageImage: {
    width: screenWidth,
    height: screenHeight,
    backfaceVisibility: "hidden", // Prevent flickering during transformations
    overflow: "visible",
  },
  pageContentContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#450693", // Ensure consistent background during animations
    overflow: "hidden", // Contain the image during transformations
  },
  doublePageContainer: {
    flexDirection: "row",
    width: screenWidth,
    height: screenHeight,
  },
  halfPageImage: {
    width: screenWidth / 2,
    height: screenHeight,
    backfaceVisibility: "hidden",
  },
  doublePageContainer: {
    flexDirection: "row",
    width: screenWidth * 2,
    height: screenHeight,
  },

  bottomBar: {
    position: "absolute",
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-evenly",
    alignItems: "center",
  },
  squircle: {
    width: 50,
    height: 50,
    borderRadius: 25,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "white",
  },
  squircleRectangle: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "white",
    borderRadius: 25,
    paddingHorizontal: 20,
    height: 50,
  },
  disabledButton: {
    opacity: 0.3,
  },
  pageCounter: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    marginHorizontal: 15,
  },
  backButtonContainer: {
    position: "absolute",
    top: 50, // Standard top padding
    left: 16,
    zIndex: 10,
  },
  backButton: {
    width: 50,
    height: 50,
    borderRadius: 20, // Squircle shape, similar to plus button
    backgroundColor: "#FFC400",
    justifyContent: "center",
    alignItems: "center",
  },
  fab: {
    position: "absolute",
    margin: 16,
    right: 0,
    top: screenHeight / 2 - 28, // Center vertically
  },
});

export default ComicReader;
