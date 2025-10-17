import React from 'react';
import { View, Text, StyleSheet, Modal } from 'react-native';
import { ActivityIndicator } from 'react-native-paper';

const ProgressModal = ({ visible, message }) => {
  return (
    <Modal visible={visible} transparent={true} animationType="fade">
      <View style={styles.container}>
        <View style={styles.modalView}>
          <ActivityIndicator animating={true} color="#FFC400" size="large" />
          <Text style={styles.messageText}>{message}</Text>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalView: {
    margin: 20,
    backgroundColor: 'white',
    borderRadius: 20,
    padding: 35,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
  },
  messageText: {
    marginTop: 15,
    fontSize: 16,
    textAlign: 'center',
  },
});

export default ProgressModal;