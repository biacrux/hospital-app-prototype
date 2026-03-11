import React, { useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Image,
  StyleSheet,
  Alert,
} from "react-native";
import * as ImagePicker from "expo-image-picker";

export default function ConfigurarConta() {
  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmarPassword, setConfirmarPassword] = useState("");
  const [profileImage, setProfileImage] = useState(require("../assets/perfil.jpg"));

 
  const escolherImagem = async () => {
    const permissionResult =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permissionResult.granted) {
      Alert.alert("Permissão necessária", "Ative o acesso à galeria para mudar a foto.");
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (!result.canceled) {
      setProfileImage({ uri: result.assets[0].uri });
    }
  };

  const confirmarDados = () => {
    Alert.alert("Dados Confirmados", `Nome: ${nome}\nEmail: ${email}`);
  };

  return (
    <View style={styles.container}>
    
      <View style={styles.header}>
        <Image source={require("../assets/logo.png")} style={styles.logo} />
      </View>

      
      <View style={styles.content}>
        <TouchableOpacity style={styles.profileContainer} onPress={escolherImagem}>
          <Image source={profileImage} style={styles.profilePic} />
        </TouchableOpacity>

        <TextInput
          style={styles.input}
          placeholder="Nome"
          value={nome}
          onChangeText={setNome}
        />
        <TextInput
          style={styles.input}
          placeholder="Email"
          value={email}
          onChangeText={setEmail}
        />
        <TextInput
          style={styles.input}
          placeholder="Telefone"
          value={telefone}
          onChangeText={setTelefone}
        />
        <TextInput
          style={styles.input}
          placeholder="Password"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
        />
        <TextInput
          style={styles.input}
          placeholder="Confirmar Password"
          secureTextEntry
          value={confirmarPassword}
          onChangeText={setConfirmarPassword}
        />

        <TouchableOpacity style={styles.button} onPress={confirmarDados}>
          <Text style={styles.buttonText}>Confirmar Dados</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}


const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#DCDCDC",
    alignItems: "center",
    justifyContent: "flex-start",
  },
  header: {
    backgroundColor: "#A0EFD0",
    width: "100%",
    alignItems: "flex-start",
    padding: 10,
  },
  logo: {
    width: 70,
    height: 70,
    resizeMode: "contain",
  },
  content: {
    backgroundColor: "#2C3E50",
    width: "90%",
    alignItems: "center",
    padding: 20,
    borderRadius: 10,
  },
  profileContainer: {
    marginBottom: 20,
  },
  profilePic: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    borderColor: "#fff",
  },
  input: {
    backgroundColor: "#fff",
    width: "100%",
    borderRadius: 20,
    padding: 10,
    marginVertical: 5,
    fontSize: 16,
  },
  button: {
    backgroundColor: "#00C851",
    padding: 12,
    borderRadius: 10,
    marginTop: 15,
  },
  buttonText: {
    color: "#fff",
    fontWeight: "bold",
    fontSize: 16,
  },
});
