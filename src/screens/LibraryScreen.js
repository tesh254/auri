
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, TextInput, RefreshControl } from 'react-native';
import { useComicContext } from '../../context/ComicContext';
import { Icon } from 'react-native-paper';
import { useNavigation } from '@react-navigation/native';

const LibraryScreen = () => {
  const { comics, getCurrentlyReadingComics } = useComicContext();
  const navigation = useNavigation();
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [currentlyReadingCount, setCurrentlyReadingCount] = useState(0);

  // Get currently reading comics count
  useEffect(() => {
    const loadCurrentlyReading = async () => {
      const readingComics = await getCurrentlyReadingComics();
      setCurrentlyReadingCount(readingComics.length);
    };
    
    loadCurrentlyReading();
  }, []);

  // Filter comics based on search query
  const filteredComics = comics.filter(comic => 
    comic.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (comic.author && comic.author.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const onRefresh = () => {
    setRefreshing(true);
    // Simulate refresh
    setTimeout(() => setRefreshing(false), 1000);
  };

  const renderComicItem = ({ item }) => (
    <TouchableOpacity 
      style={styles.comicItem}
      onPress={() => {
        // Navigate to reading screen for this comic
        navigation.navigate('ComicReader', { comic: item });
      }}
    >
      {item.cover_image ? (
        <Image source={{ uri: item.cover_image }} style={styles.comicCover} />
      ) : (
        <View style={styles.comicCoverPlaceholder}>
          <Icon source="book-open-variant" size={30} color="#ccc" />
        </View>
      )}
      <View style={styles.comicInfo}>
        <Text style={styles.comicTitle} numberOfLines={1}>{item.title}</Text>
        <Text style={styles.comicAuthor} numberOfLines={1}>{item.author ? `by ${item.author}` : 'Unknown author'}</Text>
        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { width: `${item.progress}%` }
              ]} 
            />
          </View>
          <Text style={styles.progressText}>{Math.round(item.progress)}%</Text>
        </View>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Icon source="magnify" size={20} color="#666" style={styles.searchIcon} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search comics..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Stats Bar */}
      <View style={styles.statsContainer}>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{comics.length}</Text>
          <Text style={styles.statLabel}>Total</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{currentlyReadingCount}</Text>
          <Text style={styles.statLabel}>Reading</Text>
        </View>
        <View style={styles.statItem}>
          <Text style={styles.statNumber}>{comics.filter(c => c.progress === 100).length}</Text>
          <Text style={styles.statLabel}>Completed</Text>
        </View>
      </View>

      {/* Comics List */}
      <FlatList
        data={filteredComics}
        keyExtractor={(item) => item.id}
        renderItem={renderComicItem}
        numColumns={1}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Icon source="book-multiple" size={60} color="#ccc" />
            <Text style={styles.emptyStateText}>Your library is empty</Text>
            <Text style={styles.emptyStateSubtext}>Add comics using the + button</Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'white',
    margin: 16,
    paddingHorizontal: 12,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  searchIcon: {
    marginRight: 8,
  },
  searchInput: {
    flex: 1,
    height: 40,
    fontSize: 16,
  },
  statsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 16,
    paddingVertical: 12,
    borderRadius: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  statItem: {
    alignItems: 'center',
  },
  statNumber: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#6200ee',
  },
  statLabel: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  listContainer: {
    paddingBottom: 20,
  },
  comicItem: {
    backgroundColor: 'white',
    margin: 8,
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'flex-start',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  comicCover: {
    width: 60,
    height: 90,
    borderRadius: 4,
    resizeMode: 'cover',
  },
  comicCoverPlaceholder: {
    width: 60,
    height: 90,
    borderRadius: 4,
    backgroundColor: '#e0e0e0',
    justifyContent: 'center',
    alignItems: 'center',
  },
  comicInfo: {
    flex: 1,
    marginLeft: 12,
  },
  comicTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#333',
  },
  comicAuthor: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
  },
  progressBar: {
    flex: 1,
    height: 6,
    backgroundColor: '#e0e0e0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#6200ee',
  },
  progressText: {
    fontSize: 12,
    color: '#666',
    marginLeft: 8,
    minWidth: 30,
    textAlign: 'right',
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingTop: 100,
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
});

export default LibraryScreen;
