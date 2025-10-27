import { Ionicons } from "@expo/vector-icons";
import axios from "axios";
import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import * as ImagePicker from "expo-image-picker";
import React, { useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Image,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

const { width, height } = Dimensions.get("window");

export default function CloudinaryUploaderScreen() {
  const [facing, setFacing] = useState<CameraType>("back");
  const [permission, requestPermission] = useCameraPermissions();
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [showModeSelector, setShowModeSelector] = useState(true);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const cameraRef = useRef<CameraView>(null);

  if (!permission) return <View />;

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <Text style={styles.message}>
          Ứng dụng cần quyền truy cập Camera để chụp ảnh.
        </Text>
        <TouchableOpacity style={styles.button} onPress={requestPermission}>
          <Text style={styles.buttonText}>Cấp quyền Camera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const requestMediaLibraryPermission = async () => {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Quyền bị từ chối",
        "Bạn cần cấp quyền truy cập thư viện ảnh."
      );
      return false;
    }
    return true;
  };

  const uploadToCloudinary = async (imageUri: string) => {
    setIsUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append("file", {
        uri: imageUri,
        type: "image/jpeg",
        name: "photo.jpg",
      } as any);
      formData.append("upload_preset", "unsigned_upload");

      const response = await axios.post(
        "https://api.cloudinary.com/v1_1/dlcfbiayq/image/upload",
        formData,
        {
          headers: { "Content-Type": "multipart/form-data" },
          onUploadProgress: (progressEvent) => {
            if (progressEvent.total) {
              const progress = Math.round(
                (progressEvent.loaded * 100) / progressEvent.total
              );
              setUploadProgress(progress);
            }
          },
        }
      );

      const url = response.data.secure_url;
      setUploadProgress(100);
      setTimeout(() => {
        Alert.alert("🎉 Upload thành công!", `URL:\n${url}`);
        setCapturedImage(null);
        setShowModeSelector(true);
      }, 500);
    } catch (error: any) {
      console.error("Upload error:", error?.response || error);
      Alert.alert(
        "Lỗi Upload",
        "Không thể tải ảnh lên Cloudinary. Vui lòng thử lại."
      );
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const pickImageFromGallery = async () => {
    const hasPermission = await requestMediaLibraryPermission();
    if (!hasPermission) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.8,
    });

    if (!result.canceled && result.assets?.[0]) {
      setCapturedImage(result.assets[0].uri);
      setShowModeSelector(false);
    }
  };

  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.8,
        });
        setCapturedImage(photo.uri);
      } catch (error) {
        Alert.alert("Lỗi", "Không thể chụp ảnh, thử lại sau.");
      }
    }
  };

  const handleUpload = async () => {
    if (!capturedImage) return;
    await uploadToCloudinary(capturedImage);
  };

  const toggleCameraFacing = () => {
    setFacing((cur) => (cur === "back" ? "front" : "back"));
  };

  const backToModeSelector = () => {
    setShowModeSelector(true);
    setCapturedImage(null);
  };

  if (showModeSelector) {
    return (
      <View style={styles.container}>
        <View style={styles.modeSelectorContainer}>
          <Text style={styles.modeSelectorTitle}>Chọn cách thêm ảnh</Text>
          <View style={styles.modeButtons}>
            <TouchableOpacity
              style={styles.modeButton}
              onPress={() => setShowModeSelector(false)}
            >
              <Ionicons name="camera-outline" size={50} color="#007AFF" />
              <Text style={styles.modeButtonText}>Chụp ảnh</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.modeButton}
              onPress={pickImageFromGallery}
            >
              <Ionicons name="images-outline" size={50} color="#007AFF" />
              <Text style={styles.modeButtonText}>Chọn từ thư viện</Text>
            </TouchableOpacity>
          </View>
          <Text style={{ marginTop: 20, color: "#333", textAlign: "center" }}>
            Camera permission: {permission?.status ?? "unknown"}
          </Text>
          <Text style={{ color: "#333", textAlign: "center" }}>
            Media library permission: {permission ? "granted" : "not granted"}
          </Text>
        </View>
      </View>
    );
  }

  if (capturedImage) {
    return (
      <View style={styles.container}>
        <Image source={{ uri: capturedImage }} style={styles.previewImage} />

        {isUploading && (
          <View style={styles.uploadOverlay}>
            <View style={styles.uploadContainer}>
              <ActivityIndicator size="large" color="#007AFF" />
              <Text style={styles.uploadText}>
                {uploadProgress < 100 ? "Đang upload..." : "Hoàn tất!"}
              </Text>
              <View style={styles.progressBarBackground}>
                <View
                  style={[
                    styles.progressBarFill,
                    { width: `${uploadProgress}%` },
                  ]}
                />
              </View>
              <Text style={styles.progressText}>{uploadProgress}%</Text>
            </View>
          </View>
        )}

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.backButton]}
            onPress={backToModeSelector}
          >
            <Ionicons name="arrow-back-outline" size={24} color="white" />
            <Text style={styles.buttonText}>Quay lại</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.button, styles.uploadButton]}
            onPress={handleUpload}
            disabled={isUploading}
          >
            <Ionicons name="cloud-upload-outline" size={24} color="white" />
            <Text style={styles.buttonText}>Upload</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <CameraView style={styles.camera} facing={facing} ref={cameraRef}>
        <View style={styles.cameraControls}>
          <TouchableOpacity
            style={styles.backToSelectorButton}
            onPress={backToModeSelector}
          >
            <Ionicons name="arrow-back-outline" size={30} color="white" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.captureButton} onPress={takePicture}>
            <View style={styles.captureButtonInner} />
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.flipButton}
            onPress={toggleCameraFacing}
          >
            <Ionicons name="camera-reverse-outline" size={30} color="white" />
          </TouchableOpacity>
        </View>
      </CameraView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000" },
  message: {
    textAlign: "center",
    paddingBottom: 10,
    fontSize: 16,
    color: "#333",
  },
  modeSelectorContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f5f5f5",
    paddingHorizontal: 20,
  },
  modeSelectorTitle: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 40,
    textAlign: "center",
  },
  modeButtons: {
    flexDirection: "row",
    justifyContent: "space-around",
    width: "100%",
    maxWidth: 300,
  },
  modeButton: {
    backgroundColor: "white",
    padding: 30,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
    minWidth: 120,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
    elevation: 5,
  },
  modeButtonText: {
    marginTop: 10,
    fontSize: 16,
    fontWeight: "600",
    color: "#333",
  },
  camera: { flex: 1 },
  cameraControls: {
    position: "absolute",
    bottom: 50,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 30,
  },
  backToSelectorButton: {
    backgroundColor: "rgba(0,0,0,0.5)",
    padding: 15,
    borderRadius: 30,
  },
  flipButton: {
    backgroundColor: "rgba(0,0,0,0.5)",
    padding: 15,
    borderRadius: 30,
  },
  captureButton: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: "white",
    justifyContent: "center",
    alignItems: "center",
    borderWidth: 4,
    borderColor: "rgba(255,255,255,0.3)",
  },
  captureButtonInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "white",
  },
  backButton: { backgroundColor: "#8E8E93" },
  uploadButton: { backgroundColor: "#007AFF" },
  uploadOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  uploadContainer: {
    backgroundColor: "white",
    padding: 30,
    borderRadius: 15,
    alignItems: "center",
    minWidth: 200,
  },
  uploadText: { marginTop: 15, fontSize: 18, fontWeight: "600", color: "#333" },
  progressText: {
    marginTop: 10,
    fontSize: 16,
    color: "#007AFF",
    fontWeight: "bold",
  },
  previewImage: { flex: 1, width, height, resizeMode: "contain" },
  buttonContainer: {
    position: "absolute",
    bottom: 50,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "space-around",
    paddingHorizontal: 20,
  },
  button: {
    backgroundColor: "#007AFF",
    padding: 15,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    minWidth: 120,
    justifyContent: "center",
  },
  buttonText: {
    color: "white",
    marginLeft: 8,
    fontSize: 16,
    fontWeight: "600",
  },
  progressBarBackground: {
    width: 200,
    height: 8,
    backgroundColor: "#eee",
    borderRadius: 5,
    marginTop: 10,
    overflow: "hidden",
  },
  progressBarFill: { height: "100%", backgroundColor: "#007AFF" },
});
