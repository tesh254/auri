import React, { createContext, useContext, useReducer, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Directory } from 'expo-file-system';
import { processComicFile } from '../src/services/ComicService'; // Import processComicFile

// Define initial state
const initialState = {
  comics: [], // Array of comic objects (basic info)
  comicDetails: {}, // Object with comicId as key and details as value
  readingProgress: {}, // Object with comicId as key and progress as value
  bookmarks: {}, // Object with comicId as key and array of bookmarked page indices as value
  isLoading: false,
  error: null,
};

// Action types
const actionTypes = {
  SET_LOADING: 'SET_LOADING',
  SET_ERROR: 'SET_ERROR',
  ADD_COMIC: 'ADD_COMIC',
  REMOVE_COMIC: 'REMOVE_COMIC',
  UPDATE_PROGRESS: 'UPDATE_PROGRESS',
  SET_COMICS: 'SET_COMICS',
  SET_COMIC_DETAILS: 'SET_COMIC_DETAILS',
  SET_BOOKMARKS: 'SET_BOOKMARKS',
  CLEAR_ERROR: 'CLEAR_ERROR',
};

// Reducer function
const comicReducer = (state, action) => {
  switch (action.type) {
    case actionTypes.SET_LOADING:
      return {
        ...state,
        isLoading: action.payload,
      };
    case actionTypes.SET_ERROR:
      return {
        ...state,
        error: action.payload,
        isLoading: false,
      };
    case actionTypes.ADD_COMIC:
      return {
        ...state,
        comics: [...state.comics, action.payload],
        isLoading: false,
      };
    case actionTypes.REMOVE_COMIC:
      return {
        ...state,
        comics: state.comics.filter(comic => comic.id !== action.payload),
        readingProgress: {
          ...state.readingProgress,
          [action.payload]: undefined, // Remove progress for deleted comic
        },
      };
    case actionTypes.UPDATE_PROGRESS:
      return {
        ...state,
        readingProgress: {
          ...state.readingProgress,
          [action.payload.comicId]: action.payload.progress,
        },
      };
    case actionTypes.SET_COMICS:
      return {
        ...state,
        comics: action.payload,
        isLoading: false,
      };
    case actionTypes.SET_COMIC_DETAILS:
      return {
        ...state,
        comicDetails: action.payload,
      };
    case actionTypes.SET_BOOKMARKS:
      return {
        ...state,
        bookmarks: action.payload,
      };
    case actionTypes.CLEAR_ERROR:
      return {
        ...state,
        error: null,
      };
    default:
      return state;
  }
};

// Create context
const ComicContext = createContext();

// Provider component
export const ComicProvider = ({ children }) => {
  const [state, dispatch] = useReducer(comicReducer, initialState);

  // Load comics and progress from storage when app starts
  useEffect(() => {
    loadComicData();
  }, []);

  // Load comics and progress from storage
  const loadComicData = async () => {
    try {
      dispatch({ type: actionTypes.SET_LOADING, payload: true });
      
      // Load comics with defensive handling for oversized rows
      let comics = [];
      try {
        const comicsData = await AsyncStorage.getItem('comics');
        if (comicsData) {
          comics = JSON.parse(comicsData);
        }
      } catch (err) {
        // Handle CursorWindow overflow by resetting the key
        const msg = String(err?.message || err);
        if (msg.includes('CursorWindow') || msg.includes('Row too big')) {
          console.warn('Comics entry too large, resetting stored comics list');
          await AsyncStorage.setItem('comics', JSON.stringify([]));
          comics = [];
        } else {
          throw err;
        }
      }

      if (Array.isArray(comics)) {
        dispatch({ type: actionTypes.SET_COMICS, payload: comics });

        // Load each comic's details separately
        const comicDetails = {};
        for (const comic of comics) {
          const detailsData = await AsyncStorage.getItem(`comic_details_${comic.id}`);
          if (detailsData) {
            comicDetails[comic.id] = JSON.parse(detailsData);
          }
        }
        dispatch({ type: actionTypes.SET_COMIC_DETAILS, payload: comicDetails });
      }
      
      // Load reading progress
      const progressData = await AsyncStorage.getItem('readingProgress');
      if (progressData) {
        const progressState = JSON.parse(progressData);
        for (const [comicId, progress] of Object.entries(progressState)) {
          dispatch({
            type: actionTypes.UPDATE_PROGRESS,
            payload: { comicId, progress }
          });
        }
      }
      
      // Load bookmarks
      const bookmarksData = await AsyncStorage.getItem('bookmarks');
      if (bookmarksData) {
        const bookmarksState = JSON.parse(bookmarksData);
        dispatch({
          type: actionTypes.SET_BOOKMARKS,
          payload: bookmarksState
        });
      }
      
      dispatch({ type: actionTypes.SET_LOADING, payload: false });
    } catch (error) {
      console.error('Error loading comic data:', error);
      dispatch({ type: actionTypes.SET_ERROR, payload: error.message });
    }
  };

  // Helper to prevent storing huge base64 cover images
  const sanitizeComics = (comics) => {
    const isDataUri = (s) => typeof s === 'string' && /^data:image\/[a-zA-Z]+;base64,/.test(s);
    return comics.map((c) => {
      const cover = c?.coverImage;
      if (isDataUri(cover) || (typeof cover === 'string' && cover.length > 2048 && !cover.startsWith('file://') && !cover.startsWith('content://'))) {
        return { ...c, coverImage: null };
      }
      return c;
    });
  };

  // Save comics to storage
  const saveComics = async (comics, comicDetails) => {
    try {
      const sanitized = sanitizeComics(comics);
      await AsyncStorage.setItem('comics', JSON.stringify(sanitized));
      
      // Save each comic's details separately to avoid row size limits
      for (const [comicId, details] of Object.entries(comicDetails)) {
        await AsyncStorage.setItem(`comic_details_${comicId}`, JSON.stringify(details));
      }
      
      dispatch({ type: actionTypes.SET_COMICS, payload: sanitized });
      dispatch({ type: actionTypes.SET_COMIC_DETAILS, payload: comicDetails });
    } catch (error) {
      console.error('Error saving comics:', error);
      dispatch({ type: actionTypes.SET_ERROR, payload: error.message });
    }
  };

  // Save bookmarks to storage
  const saveBookmarks = async (bookmarks) => {
    try {
      await AsyncStorage.setItem('bookmarks', JSON.stringify(bookmarks));
      dispatch({
        type: actionTypes.SET_BOOKMARKS,
        payload: bookmarks
      });
    } catch (error) {
      console.error('Error saving bookmarks:', error);
      dispatch({ type: actionTypes.SET_ERROR, payload: error.message });
    }
  };

  // Save reading progress to storage
  const saveReadingProgress = async (comicId, progress) => {
    try {
      const currentProgress = state.readingProgress;
      const updatedProgress = {
        ...currentProgress,
        [comicId]: progress,
      };
      
      await AsyncStorage.setItem('readingProgress', JSON.stringify(updatedProgress));
      dispatch({
        type: actionTypes.UPDATE_PROGRESS,
        payload: { comicId, progress }
      });
    } catch (error) {
      console.error('Error saving reading progress:', error);
      dispatch({ type: actionTypes.SET_ERROR, payload: error.message });
    }
  };

  // Add a new comic
  const addComic = async (comicData) => {
    try {
      dispatch({ type: actionTypes.SET_LOADING, payload: true });
      
      // Process the comic file to extract metadata and cover image
      const processedData = await processComicFile(comicData.filePath, comicData.title);
      
      const { pages, ...restOfProcessedData } = processedData;

      const newComic = {
        ...restOfProcessedData,
        addedDate: new Date().toISOString(),
        lastReadDate: null,
        progress: 0,
      };

      const { id, title, author, coverImage, addedDate, lastReadDate, progress, totalPages } = newComic;

      const basicComicInfo = { id, title, author, coverImage, addedDate, lastReadDate, progress };
      const comicDetails = { filePath: newComic.filePath, extractedDir: newComic.extractedDir, totalPages, pages };

      const updatedComics = [...state.comics, basicComicInfo];
      const updatedComicDetails = { ...state.comicDetails, [id]: comicDetails };

      await saveComics(updatedComics, updatedComicDetails);
      
      return newComic;
    } catch (error) {
      console.error('Error adding comic:', error);
      dispatch({ type: actionTypes.SET_ERROR, payload: error.message });
      return null;
    }
  };

  // Remove a comic
  const deleteComic = async (comicId) => {
    try {
      const updatedComics = state.comics.filter(comic => comic.id !== comicId);
      const { [comicId]: _, ...updatedComicDetails } = state.comicDetails;

      await saveComics(updatedComics, updatedComicDetails);
      
      // Remove the individual comic details entry
      await AsyncStorage.removeItem(`comic_details_${comicId}`);
      
      dispatch({ type: actionTypes.REMOVE_COMIC, payload: comicId });
      
      // Remove comic files from file system
      const comic = state.comics.find(c => c.id === comicId);
      if (comic && state.comicDetails[comicId] && state.comicDetails[comicId].extractedDir) {
        try {
          const dir = new Directory(state.comicDetails[comicId].extractedDir);
          if (dir.exists) {
            dir.delete();
          }
        } catch (fsError) {
          console.error('Error deleting comic files:', fsError);
        }
      }
    } catch (error) {
      console.error('Error removing comic:', error);
      dispatch({ type: actionTypes.SET_ERROR, payload: error.message });
    }
  };

  // Update reading progress
  const updateReadingProgress = async (comicId, progress) => {
    if (progress < 0) progress = 0;
    if (progress > 100) progress = 100;
    
    await saveReadingProgress(comicId, progress);
    
    // Update comic's last read date and progress
    const updatedComics = state.comics.map(comic => 
      comic.id === comicId 
        ? { ...comic, progress, lastReadDate: new Date().toISOString() } 
        : comic
    );
    
    await saveComics(updatedComics, state.comicDetails);
    
    // Automatically remove bookmarks when comic reaches 100% completion
    if (progress >= 100 && state.bookmarks[comicId] && state.bookmarks[comicId].length > 0) {
      const updatedBookmarks = { ...state.bookmarks };
      delete updatedBookmarks[comicId];
      
      await AsyncStorage.setItem('bookmarks', JSON.stringify(updatedBookmarks));
      dispatch({ type: actionTypes.SET_BOOKMARKS, payload: updatedBookmarks });
    }
  };

  // Get reading progress for a comic
  const getReadingProgress = (comicId) => {
    return state.readingProgress[comicId] || 0;
  };

  // Get recently read comics (sorted by most recent reading activity, excluding 100% read)
  const getRecentlyReadComics = () => {
    return state.comics
      .filter(comic => comic.lastReadDate && comic.progress > 0 && comic.progress < 100)
      .sort((a, b) => new Date(b.lastReadDate) - new Date(a.lastReadDate));
  };

  // Get completed comics (100% read)
  const getCompletedComics = () => {
    return state.comics
      .filter(comic => comic.progress >= 100)
      .sort((a, b) => new Date(b.lastReadDate || b.addedDate) - new Date(a.lastReadDate || a.addedDate));
  };

  // Get main comics (all comics excluding those in other priority sections)
  const getMainComics = () => {
    const recentlyReadIds = new Set(getRecentlyReadComics().map(comic => comic.id));
    const bookmarkedIds = new Set(getBookmarkedComics().map(comic => comic.id));
    const completedIds = new Set(getCompletedComics().map(comic => comic.id));
    
    return state.comics
      .filter(comic => 
        !recentlyReadIds.has(comic.id) && 
        !bookmarkedIds.has(comic.id) && 
        !completedIds.has(comic.id)
      )
      .sort((a, b) => new Date(b.addedDate) - new Date(a.addedDate));
  };

  // Get comics currently being read (progress > 0 and < 100)
  const getCurrentlyReadingComics = () => {
    return state.comics
      .filter(comic => comic.progress > 0 && comic.progress < 100)
      .sort((a, b) => new Date(b.lastReadDate) - new Date(a.lastReadDate));
  };

  // Get recently added comics
  const getRecentlyAddedComics = () => {
    return [...state.comics]
      .sort((a, b) => new Date(b.addedDate) - new Date(a.addedDate))
      .slice(0, 10);
  };

  // Set cover image for a comic
  const setCoverImage = async (comicId, coverImageUri) => {
    try {
      // Avoid storing base64 data URIs
      const isDataUri = (s) => typeof s === 'string' && /^data:image\/[a-zA-Z]+;base64,/.test(s);
      const safeUri = isDataUri(coverImageUri) ? null : coverImageUri;

      const updatedComics = state.comics.map(comic =>
        comic.id === comicId ? { ...comic, coverImage: safeUri } : comic
      );
      await saveComics(updatedComics, state.comicDetails);
    } catch (error) {
      console.error('Error setting cover image:', error);
      dispatch({ type: actionTypes.SET_ERROR, payload: error.message });
    }
  };

  // Toggle bookmark for a specific page in a comic
  const toggleBookmark = async (comicId, pageIndex) => {
    try {
      const currentBookmarks = state.bookmarks[comicId] || [];
      const bookmarkExists = currentBookmarks.includes(pageIndex);
      let newBookmarks;

      if (bookmarkExists) {
        // Remove bookmark
        newBookmarks = currentBookmarks.filter(page => page !== pageIndex);
      } else {
        // Add bookmark
        newBookmarks = [...currentBookmarks, pageIndex];
      }

      const updatedBookmarks = {
        ...state.bookmarks,
        [comicId]: newBookmarks,
      };

      await saveBookmarks(updatedBookmarks);
    } catch (error) {
      console.error('Error toggling bookmark:', error);
      dispatch({ type: actionTypes.SET_ERROR, payload: error.message });
    }
  };

  // Get bookmarks for a specific comic
  const getBookmarksForComic = (comicId) => {
    return state.bookmarks[comicId] || [];
  };

  // Check if a specific page is bookmarked
  const isPageBookmarked = (comicId, pageIndex) => {
    const bookmarks = state.bookmarks[comicId] || [];
    return bookmarks.includes(pageIndex);
  };

  // Get comics that have bookmarks
  const getBookmarkedComics = () => {
    const bookmarkedComicIds = Object.keys(state.bookmarks).filter(
      comicId => state.bookmarks[comicId] && state.bookmarks[comicId].length > 0
    );
    
    return state.comics.filter(comic => bookmarkedComicIds.includes(comic.id));
  };

  // Check if a comic has any bookmarks
  const hasBookmarks = (comicId) => {
    const bookmarks = state.bookmarks[comicId] || [];
    return bookmarks.length > 0;
  };

  const value = {
    ...state,
    addComic,
    deleteComic,
    updateReadingProgress,
    getReadingProgress,
    getCurrentlyReadingComics,
    getRecentlyReadComics,
    getCompletedComics,
    getMainComics,
    getRecentlyAddedComics,
    setCoverImage, // Expose setCoverImage
    toggleBookmark,
    getBookmarksForComic,
    isPageBookmarked,
    getBookmarkedComics,
    hasBookmarks,
  };

  return (
    <ComicContext.Provider value={value}>
      {children}
    </ComicContext.Provider>
  );
};

// Custom hook to use the context
export const useComicContext = () => {
  const context = useContext(ComicContext);
  if (!context) {
    throw new Error('useComicContext must be used within a ComicProvider');
  }
  return context;
};