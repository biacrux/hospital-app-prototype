import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Image } from 'react-native';

export default function AdicionarEnfermaria() {
  const [hospital, setHospital] = useState('');
  const [servico, setServico] = useState('');
  const [Piso, setPiso] = useState('');
  const [enfermaria, setEnfermaria] = useState('');
  const [capacidade, setCapacidade] = useState('');

  const validar = () => {
    console.log({
      hospital,
      servico,
      descricao
    });
  };

  return (
    <View style={styles.container}>
   
      <View style={styles.header}>
        <Image
        source={require("../assets/logo.png")} 
          style={styles.logo}
        />
        <View style={styles.profile}>
          <Image
            source={require("../assets/perfil.jpg")}
            style={styles.avatar}
          />
          <Text style={styles.userName}>Fulano</Text>
        </View>
      </View>

   
      <Text style={styles.title}>Adicionar Enfermaria</Text>

      
      <View style={styles.form}>
        <TextInput
          style={styles.input}
          placeholder="Hospital:"
          placeholderTextColor="#333"
          value={hospital}
          onChangeText={setHospital}
        />

        <TextInput
          style={styles.input}
          placeholder="Serviço:"
          placeholderTextColor="#333"
          value={servico}
          onChangeText={setServico}
        />
        <TextInput
          style={styles.input}
          placeholder="Enfermaria:"
          placeholderTextColor="#333"
          value={enfermaria}
          onChangeText={setEnfermaria}
        />
         <TextInput
          style={styles.input}
          placeholder="Piso:"
          placeholderTextColor="#333"
          value={Piso}
          onChangeText={setPiso}
        />
            <TextInput
          style={styles.input}
          placeholder="Capacidade:"
          placeholderTextColor="#333"
          value={capacidade}
          onChangeText={setCapacidade}
        />
    

        <TouchableOpacity style={styles.button} onPress={validar}>
          <Text style={styles.buttonText}>Validar</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#313A6D',
    alignItems: 'center',
    paddingVertical: 0,
  },
  header: {
    width: '100%',
    backgroundColor: '#A8E6CF',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 5,
    marginTop:0,
  },
  logo: {
    width: 80,
    height: 80,
    borderRadius: 10,
  },
  profile: {
    alignItems: 'center',
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 50,
  },
  userName: {
    fontSize: 22,
    color: '#1E1E1E',
  },
  title: {
    fontSize: 20,
    color: '#fff',
    marginTop: 75,
    marginBottom:25,
    fontWeight: 'bold',
  },
  form: {
    marginTop: 20,
    backgroundColor: '#A8E6CF',
    width: '85%',
    borderRadius: 15,
    padding: 15,
    alignItems: 'center',
  },
  input: {
    width: '90%',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 10,
    marginBottom: 12,
    fontSize: 16,
    color: '#000',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
    borderRadius: 15,
  },
  button: {
    backgroundColor: '#A8E6CF',
    marginTop: 10,
    paddingHorizontal: 40,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#313A6D',
  },
  buttonText: {
    color: '#313A6D',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
