import { File, Directory, Paths } from 'expo-file-system';
import * as Unarchive from 'react-native-unarchive';
import { Alert } from 'react-native';

// Use cacheDirectory for temporary extraction files to avoid permission issues
const COMIC_CACHE_DIR = new Directory(Paths.cache, 'comics');

// Create the comics cache directory if it doesn't exist
const ensureComicCacheDir = () => {
  try {
    COMIC_CACHE_DIR.create({ intermediates: true, idempotent: true });
    console.log('Comic cache directory ensured:', COMIC_CACHE_DIR.uri);
  } catch (error) {
    console.error('Error ensuring comic cache directory:', error);
    throw new Error(`Failed to create comic cache directory: ${error.message}`);
  }
};

// Get all image files from extracted comic directory
export const getImageFiles = async (extractedDir) => {
  try {
    const dir = extractedDir instanceof Directory ? extractedDir : new Directory(extractedDir);
    let imageFiles = [];

    const listItems = (currentDir) => {
      const items = currentDir.list();
      for (const item of items) {
        if (item instanceof File && /\.(jpg|jpeg|png|gif)$/i.test(item.name)) {
          imageFiles.push(item);
        } else if (item instanceof Directory) {
          listItems(item);
        }
      }
    };

    listItems(dir);

    imageFiles.sort((a, b) => {
      const numA = a.name.match(/\d+/)?.[0] ? parseInt(a.name.match(/\d+/)[0]) : 0;
      const numB = b.name.match(/\d+/)?.[0] ? parseInt(b.name.match(/\d+/)[0]) : 0;
      return numA - numB;
    });

    return imageFiles;
  } catch (error) {
    console.error('Error reading directory:', extractedDir, error);
    return [];
  }
};

// Extract comic file (.cbr/.cbz) to cache directory
export const extractComic = async (comicFilePath) => {
  try {
    ensureComicCacheDir();
    
    // Sanitize comicId to avoid invalid characters
    const comicId = `comic_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`.replace(/[^a-zA-Z0-9_-]/g, '');
    const comicDir = COMIC_CACHE_DIR.createDirectory(comicId);

    // Log paths for debugging
    console.log('Extracting comic from:', comicFilePath, 'to:', comicDir.uri);
    
    // Ensure the extraction directory exists
    comicDir.create({ intermediates: true, idempotent: true });

    // Ensure the comic file path is a valid file:// URI
    const sourceUri = comicFilePath.startsWith('file://') ? comicFilePath : `file://${comicFilePath}`;
    
    // Paths for unarchive must be raw filesystem paths (no file://)
    const sourcePathFs = sourceUri.replace('file://', '');
    const destPathFs = comicDir.uri.replace('file://', '');
    
    // Extract the archive using proper paths
    await Unarchive.unarchive(sourcePathFs, destPathFs);
    
    // Get the image files from the extracted directory
    const imageFiles = await getImageFiles(comicDir);
    
    // Create page objects with file paths (use URIs for React Native Image)
    const pages = imageFiles.map((file, index) => ({
      id: `${comicId}_page_${index}`,
      uri: file.uri,
      fileName: file.name,
    }));
    
    return {
      id: comicId,
      pages,
      extractedDir: comicDir.uri,
    };
  } catch (error) {
    console.error('Error extracting comic:', error);
    Alert.alert('Error', `Failed to extract comic file: ${error.message}`);
    throw new Error(`Failed to extract comic: ${error.message}`);
  }
};

// Get comic metadata from file name or extracted content
export const getComicMetadata = async (comicFilePath, fileName) => {
  try {
    // Extract basic info from file name
    const baseName = fileName.replace(/\.[^/.]+$/, ""); // Remove extension
    
    // For now, use file name as title; future versions could parse detailed metadata
    return {
      title: baseName,
      author: 'Unknown',
      totalPages: 0, // Set after extraction
    };
  } catch (error) {
    console.error('Error getting comic metadata:', error);
    throw new Error(`Failed to get comic metadata: ${error.message}`);
  }
};

// Process a newly added comic file
export const processComicFile = async (uri, fileName) => {
  try {
    // Get metadata from the file
    const metadata = await getComicMetadata(uri, fileName);
    
    // Extract the comic to get pages
    const extractedData = await extractComic(uri);
    
    // Update metadata with page count
    const updatedMetadata = {
      ...metadata,
      totalPages: extractedData.pages.length,
      filePath: uri,
      extractedDir: extractedData.extractedDir,
      pages: extractedData.pages,
      coverImage: null,
    };
    
    console.log('Processed comic:', updatedMetadata.title);
    return {
      ...updatedMetadata,
      id: extractedData.id,
    };
  } catch (error) {
    console.error('Error processing comic file:', error);
    throw new Error(`Failed to process comic file: ${error.message}`);
  }
};

// Clean up extracted comic files when comic is removed
export const cleanupComicFiles = async (extractedDir) => {
  try {
    if (extractedDir) {
      const dir = extractedDir instanceof Directory ? extractedDir : new Directory(extractedDir);
      if (dir.exists) {
        dir.delete();
        console.log('Cleaned up comic files:', dir.uri);
      }
    }
  } catch (error) {
    console.error('Error cleaning up comic files:', error);
  }
};
