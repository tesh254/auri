
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, ScrollView, Alert } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { Image } from 'expo-image';
import { useComicContext } from '../../context/ComicContext';
import { Icon } from 'react-native-paper';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { SvgXml } from 'react-native-svg';

const appLogoSvg = `
<svg width="300" height="296" viewBox="0 0 300 296" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M300 0V296H0V98.6667H100V197.333H200V98.6667H100V0H300Z" fill="#FFC400"/>
</svg>
`;

const fallbackSvg = `
<svg width="300" height="296" viewBox="0 0 300 296" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M300 0V296H0V98.6667H100V197.333H200V98.6667H100V0H300Z" fill="black"/>
</svg>
`;

const HomeScreen = () => {
  const { 
    getRecentlyReadComics, 
    getBookmarkedComics, 
    getMainComics, 
    getCompletedComics, 
    hasBookmarks, 
    deleteComic 
  } = useComicContext();
  const navigation = useNavigation();
  const isFocused = useIsFocused(); // Add this line
  
  const [recentlyRead, setRecentlyRead] = useState([]);
  const [bookmarkedComics, setBookmarkedComics] = useState([]);
  const [mainComics, setMainComics] = useState([]);
  const [completedComics, setCompletedComics] = useState([]);

  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (isFocused) {
      loadComics();
    }
  }, [isFocused]); // Add isFocused to the dependency array

  const loadComics = async () => {
    const recentlyReadData = getRecentlyReadComics();
    const bookmarkedData = getBookmarkedComics();
    const mainComicsData = getMainComics();
    const completedData = getCompletedComics();
    
    setRecentlyRead(recentlyReadData);
    setBookmarkedComics(bookmarkedData);
    setMainComics(mainComicsData);
    setCompletedComics(completedData);
  };

    const sections = [];
    
    // 1. Recently Read Section (Top Priority)
    if (recentlyRead.length > 0) {
      sections.push({
        title: 'Recently Read',
        data: recentlyRead,
        priority: 1,
      });
    }
    
    // 2. Bookmarked Section (Secondary Priority)
    if (bookmarkedComics.length > 0) {
      sections.push({
        title: 'Bookmarked Comics',
        data: bookmarkedComics,
        priority: 2,
      });
    }
    
    // 3. Main Comics Section (Tertiary Priority)
    if (mainComics.length > 0) {
      sections.push({
        title: 'All Comics',
        data: mainComics,
        priority: 3,
      });
    }
    
    // 4. Read Section (Bottom Priority)
    if (completedComics.length > 0) {
      sections.push({
        title: 'Completed',
        data: completedComics,
        priority: 4,
        isCompleted: true, // Flag for visual distinction
      });
    }

  return (
    <>
      <StatusBar style="light" backgroundColor="#FFC400" />
      <FlatList
        style={styles.container}
        data={sections}
        keyExtractor={(item, index) => item.title + index}
        ListHeaderComponent={() => (
          <View style={[styles.header, { paddingTop: insets.top + 16 }]}>
            <SvgXml xml={appLogoSvg} width="150" height="32" />
          </View>
        )}
        ListFooterComponent={() => (
          <View style={styles.footer}>
            <Text style={styles.footerText}>made by knnls ❤️</Text>
          </View>
        )}
        contentContainerStyle={styles.contentContainer}
      renderItem={({ item: section }) => (
        <View style={styles.section}>
          <Text style={[
            styles.sectionTitle,
            section.isCompleted && styles.completedSectionTitle
          ]}>
            {section.title}
          </Text>
          {section.data.length > 0 ? (
            <FlatList
              data={section.data}
              numColumns={3}
              keyExtractor={(comic) => comic.id}
              renderItem={({ item: comic }) => (
                <TouchableOpacity
                  style={[
                    styles.comicCard,
                    section.isCompleted && styles.completedComicCard
                  ]}
                  onPress={() => {
                    navigation.navigate('ComicReader', { comic: comic });
                  }}
                  onLongPress={() => {
                    Alert.alert(
                      'Delete Comic',
                      `Are you sure you want to delete ${comic.title}?`,
                      [
                        {
                          text: 'Cancel',
                          style: 'cancel',
                        },
                        {
                          text: 'Delete',
                          onPress: () => deleteComic(comic.id),
                          style: 'destructive',
                        },
                      ]
                    );
                  }}
                >
                  {comic.coverImage ? (
                    <Image 
                      source={{ uri: comic.coverImage }} 
                      style={[
                        styles.coverImage,
                        section.isCompleted && styles.completedCoverImage
                      ]} 
                      contentFit="contain" 
                    />
                  ) : (
                    <View style={[
                      styles.placeholderCover, 
                      { opacity: section.isCompleted ? 0.3 : 0.5 }
                    ]}>
                      <SvgXml xml={fallbackSvg} width="80" height="120" />
                      <Text style={styles.comicTitleOnPlaceholder}>{comic.title}</Text>
                    </View>
                  )}
                  <View style={styles.progressContainer}>
                    <View style={[
                      styles.progressSquircle,
                      section.isCompleted && styles.completedProgressSquircle
                    ]}>
                      <Text style={[
                        styles.progressText,
                        section.isCompleted && styles.completedProgressText
                      ]}>
                        {Math.round(comic.progress)}%
                      </Text>
                    </View>
                  </View>
                  {hasBookmarks(comic.id) && (
                    <View style={styles.bookmarkContainer}>
                      <View style={styles.bookmarkSquircle}>
                        <Icon source="bookmark" size={16} color="#FFC400" />
                      </View>
                    </View>
                  )}
                </TouchableOpacity>
              )}
            />
          ) : (
            <View style={styles.emptyState}>
              <Icon source="book-plus" size={60} color="#ccc" />
              <Text style={styles.emptyStateText}>No comics yet</Text>
              <Text style={styles.emptyStateSubtext}>Tap the + button to add your first comic</Text>
            </View>
          )}
        </View>
      )}
    />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#450693',
  },
  header: {
    alignItems: 'center',
    paddingTop: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
  },
  section: {
    margin: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
    marginLeft: 16,
    color: 'white',
  },
  comicCard: {
    flex: 1,
    margin: 1,
    alignItems: 'center',
    aspectRatio: 2 / 3,
  },
  coverImage: {
    width: '100%',
    height: '100%',
  },
  placeholderCover: {
    width: '100%',
    height: '100%',
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  comicTitleOnPlaceholder: {
    position: 'absolute',
    bottom: 8,
    left: 8,
    right: 8,
    textAlign: 'center',
    color: 'black',
    fontWeight: 'bold',
  },
  progressContainer: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  progressSquircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  progressText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  bookmarkContainer: {
    position: 'absolute',
    top: 8,
    left: 8,
  },
  bookmarkSquircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyStateText: {
    fontSize: 18,
    fontWeight: '500',
    marginTop: 10,
    color: '#666',
  },
  emptyStateSubtext: {
    fontSize: 14,
    color: '#999',
    marginTop: 5,
    textAlign: 'center',
  },
  contentContainer: {
    paddingBottom: 120, // Add padding to ensure content doesn't go under the plus button
  },
  footer: {
    paddingVertical: 20,
    alignItems: 'center',
    marginTop: 10,
  },
  footerText: {
    fontSize: 14,
    color: '#ccc',
    textAlign: 'center',
  },
  // Completed comics styles for visual distinction
  completedSectionTitle: {
    opacity: 0.7,
    color: '#ccc',
  },
  completedComicCard: {
    opacity: 0.6,
  },
  completedCoverImage: {
    opacity: 0.5,
  },
  completedProgressSquircle: {
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  completedProgressText: {
    color: '#ccc',
  },
});

export default HomeScreen;
