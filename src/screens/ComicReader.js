import React, { useState, useEffect, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  Image,
  Dimensions,
  TouchableOpacity,
  Alert,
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
import { Icon } from "react-native-paper";
import { useComicContext } from "../../context/ComicContext";
import { useNavigation } from "@react-navigation/native";
import * as ScreenOrientation from "expo-screen-orientation";
import { getImageFiles } from "../services/ComicService";
import { LinearGradient } from "expo-linear-gradient";
import Carousel from 'react-native-reanimated-carousel';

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

const CarouselItem = ({ item, onZoom }) => {
  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const lastOffset = useSharedValue({ x: 0, y: 0 });
  const lastScale = useSharedValue(1);

  const pinchGesture = Gesture.Pinch()
    .onStart(() => {
      runOnJS(onZoom)(true);
    })
    .onUpdate((event) => {
      const newScale = Math.max(1, Math.min(event.scale * lastScale.value, 3));
      scale.value = newScale;
    })
    .onEnd((event) => {
      lastScale.value = scale.value;
      if (scale.value === 1) {
        runOnJS(onZoom)(false);
      }
    });

  const panGesture = Gesture.Pan()
    .enabled(scale.value > 1)
    .onUpdate((event) => {
      if (scale.value > 1) {
        translateX.value = lastOffset.value.x + event.translationX;
        translateY.value = lastOffset.value.y + event.translationY;
      }
    })
    .onEnd(() => {
      lastOffset.value = { x: translateX.value, y: translateY.value };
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

  return (
    <GestureDetector gesture={Gesture.Simultaneous(pinchGesture, panGesture)}>
      <Animated.View style={[styles.pageContentContainer, animatedStyle]}>
        <Image
          source={{ uri: item.uri }}
          style={styles.pageImage}
          resizeMode="contain"
        />
      </Animated.View>
    </GestureDetector>
  );
};

const ComicReader = ({ route }) => {
  const { comic: basicComicInfo } = route.params;
  const {
    comics,
    comicDetails,
    updateReadingProgress,
    getReadingProgress,
    setCoverImage,
    toggleBookmark,
    isPageBookmarked,
  } = useComicContext();
  
  // Use basicComicInfo.id as the stable comic ID for reading progress
  const comicId = basicComicInfo.id;
  
  // Get the updated comic data from the comics array for cover image, but use basicComicInfo as base
  const updatedComicInfo = comics.find(c => c.id === comicId);
  const comic = {
    ...basicComicInfo,
    ...(comicDetails[comicId] || {}),
    // Only add coverImage if we found the updated comic info
    ...(updatedComicInfo && updatedComicInfo.coverImage ? { coverImage: updatedComicInfo.coverImage } : {}),
  };
  const navigation = useNavigation();
  const carouselRef = useRef(null);

  const [currentPage, setCurrentPage] = useState(0);
  const [pages, setPages] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [uiVisible, setUiVisible] = useState(true);
  const [isZoomed, setIsZoomed] = useState(false);
  const [initialPageLoaded, setInitialPageLoaded] = useState(false);

  const headerOpacity = useSharedValue(1);
  const bottomBarOpacity = useSharedValue(1);

  useEffect(() => {
    let headerTimeout;
    let bottomBarTimeout;

    if (uiVisible) {
      headerTimeout = setTimeout(() => {
        headerOpacity.value = withTiming(0);
      }, 5000);

      bottomBarTimeout = setTimeout(() => {
        bottomBarOpacity.value = withTiming(0);
      }, 5000);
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
    ScreenOrientation.unlockAsync();

    return () => {
      ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT);
    };
  }, [comicId]); // Use stable comicId instead of comic.id

  useEffect(() => {
    if (pages.length > 0 && !initialPageLoaded) {
      loadReadingProgress();
    }
  }, [pages, initialPageLoaded]);

  const loadComicPages = async () => {
    try {
      setIsLoading(true);
      if (comic.pages && comic.pages.length > 0) {
        setPages(comic.pages);
      } else if (comic.extractedDir) {
        const imageFiles = await getImageFiles(comic.extractedDir);
        const pagesFromDir = imageFiles.map((file, index) => ({
          id: `${comicId}_page_${index}`, // Use stable comicId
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

  const loadReadingProgress = () => {
    const progress = getReadingProgress(comicId);
    if (progress > 0 && pages.length > 0) {
      const pageAtProgress = Math.floor((progress / 100) * (pages.length - 1));
      setCurrentPage(pageAtProgress);
      // Use a longer timeout and ensure the carousel is ready
      setTimeout(() => {
        if (carouselRef.current) {
          carouselRef.current.scrollTo({ index: pageAtProgress, animated: false });
        }
        setInitialPageLoaded(true);
      }, 200);
    } else {
      setInitialPageLoaded(true);
    }
  };

  const handlePageChange = (newPage) => {
    if (newPage >= 0 && newPage < pages.length) {
      setCurrentPage(newPage);
      const progress = (newPage / (pages.length - 1)) * 100;
      updateReadingProgress(comicId, progress); // Use stable comicId
    }
  };

  const goToNextPage = () => {
    if (currentPage < pages.length - 1) {
      carouselRef.current.next();
    }
  };

  const goToPrevPage = () => {
    if (currentPage > 0) {
      carouselRef.current.prev();
    }
  };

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

  if (isLoading || pages.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <PulsingIcon />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.logoContainer}>
        <SvgXml xml={appLogoSvg} width={Math.min(screenWidth * 0.12, 50)} height={Math.min(screenWidth * 0.12, 50)} />
      </View>
      <Animated.View style={[styles.backButtonContainer, headerAnimatedStyle]}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => navigation.goBack()}
        >
          <Icon source="arrow-left" size={24} color="#450693" />
        </TouchableOpacity>
      </Animated.View>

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
        <Carousel
          ref={carouselRef}
          loop={false}
          width={screenWidth}
          height={screenHeight}
          windowSize={1}
          data={pages}
          defaultIndex={currentPage}
          onSnapToItem={(index) => handlePageChange(index)}
          enabled={!isZoomed}
          style={{ backgroundColor: '#450693' }}
          renderItem={({ item }) => (
            <CarouselItem item={item} onZoom={setIsZoomed} />
          )}
        />
        <View style={styles.navigationContainer} pointerEvents="box-none">
          <TouchableOpacity style={styles.navButton} onPress={goToPrevPage} />
          <TouchableOpacity style={styles.navButton} onPress={goToNextPage} />
        </View>
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          onPress={() => setUiVisible(!uiVisible)}
        />
      </View>

      <Animated.View style={[styles.bottomBar, bottomBarAnimatedStyle]}>
        <View style={styles.squircle}>
          <TouchableOpacity
            onPress={() => {
              if (pages[currentPage]) {
                setCoverImage(comicId, pages[currentPage].uri); // Use stable comicId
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

        <View style={styles.squircleRectangle}>
          <Text style={[styles.pageCounter, { color: "black" }]}>
            {currentPage + 1} / {pages.length}
          </Text>
        </View>

        <View
          style={[
            styles.squircle,
            {
              backgroundColor: isPageBookmarked(comicId, currentPage) // Use stable comicId
                ? "#FFC400"
                : "white",
            },
          ]}
        >
          <TouchableOpacity
            onPress={() => toggleBookmark(comicId, currentPage)} // Use stable comicId
          >
            <Icon
              source={
                isPageBookmarked(comicId, currentPage) // Use stable comicId
                  ? "bookmark"
                  : "bookmark-outline"
              }
              size={24}
              color={
                isPageBookmarked(comicId, currentPage) // Use stable comicId
                  ? "#450693"
                  : "black"
              }
            />
          </TouchableOpacity>
        </View>
      </Animated.View>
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
    top: 50,
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 10,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#FFC400",
  },
  pageContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#450693",
  },
  gradient: {
    ...StyleSheet.absoluteFillObject,
  },
  pageImage: {
    width: screenWidth,
    height: screenHeight,
  },
  pageContentContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#450693",
  },
  bottomBar: {
    position: "absolute",
    bottom: 20,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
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
  pageCounter: {
    color: "white",
    fontSize: 16,
    fontWeight: "bold",
    marginHorizontal: 15,
  },
  backButtonContainer: {
    position: "absolute",
    top: 50,
    left: 16,
    zIndex: 10,
  },
  backButton: {
    width: 50,
    height: 50,
    borderRadius: 20,
    backgroundColor: "#FFC400",
    justifyContent: "center",
    alignItems: "center",
  },
  navigationContainer: {
    position: 'absolute',
    top: 80, // Adjust this value to not cover the top bar
    bottom: 80, // Adjust this value to not cover the bottom bar
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    zIndex: 10, // Make sure it's on top
  },
  navButton: {
    width: '25%',
    height: '100%',
  },
});

export default ComicReader;
