import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Modal,
} from "react-native";
import { getCurrentAdmin, logoutAdmin } from "./services/AdminAuthService";

export default function HomeScreen({ navigation }) {
  const [menuVisible, setMenuVisible] = useState(false);
  const [adminAtual, setAdminAtual] = useState(null);
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);

  useEffect(() => {
    carregarAdminAtual();
  }, []);

  const carregarAdminAtual = async () => {
    try {
      const result = await getCurrentAdmin();
      if (result.success) {
        setAdminAtual(result.admin);
        setIsSuperAdmin(result.isSuperAdmin);
      }
    } catch (error) {
      console.error('Erro ao carregar admin atual:', error);
    }
  };

  const toggleMenu = () => {
    setMenuVisible(!menuVisible);
  };

  return (
    <View style={styles.container}>
      {/* BARRA SUPERIOR */}
      <View style={styles.header}>
        {/* LOGO */}
        <Image
          source={require("../assets/logo.png")} 
          style={styles.logo}
          resizeMode="contain"
        />

        {/* BOTÃO MENU CENTRAL */}
        <TouchableOpacity onPress={toggleMenu} style={styles.menuButtonTop}>
          <Text style={styles.menuIcon}>☰</Text>
        </TouchableOpacity>

        {/* FOTO E NOME DO UTILIZADOR */}
        <View style={styles.profileContainer}>
          <Image
            source={require("../assets/perfil.jpg")} 
            style={styles.profilePic}
          />
          <Text style={styles.username}>
            {adminAtual?.nome || 'Admin'}
          </Text>
          {isSuperAdmin && (
            <Text style={styles.userLevel}>Superadmin</Text>
          )}
        </View>
      </View>

      {/* IMAGEM DE FUNDO */}
      <Image
        source={require("../assets/fundo.png")} 
        style={styles.image}
        resizeMode="cover"
      />

      {/* TEXTO PRINCIPAL */}
      <Text style={styles.mainText}>VOCÊ É IMPORTANTE PRA GENTE.</Text>

      {/* BOTÃO TROCAR PERFIL */}
      <View style={styles.footerContainer}>
        <TouchableOpacity 
          style={styles.trocarPerfilButton}
          onPress={async () => {
            try {
              await logoutAdmin();
              navigation?.reset({
                index: 0,
                routes: [{ name: 'PerfilSelector' }],
              });
            } catch (error) {
              console.error('Erro ao fazer logout:', error);
            }
          }}
        >
          <Text style={styles.trocarPerfilText}>← Trocar Perfil</Text>
        </TouchableOpacity>
      </View>

      {/* MODAL DO MENU */}
      <Modal transparent visible={menuVisible} animationType="fade">
        <View style={styles.overlay}>
          <View style={styles.menuBox}>
            <Text style={styles.menuTitle}>MENU</Text>

            <TouchableOpacity 
              style={styles.menuButton}
              onPress={() => {
                toggleMenu();
                navigation?.navigate('GerirHospital');
              }}
            >
              <Text style={styles.menuText}>Gerir Hospital</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.menuButton, styles.addButton]}
              onPress={() => {
                toggleMenu();
                navigation?.navigate('AdicionarMedico');
              }}
            >
              <Text style={[styles.menuText, styles.addButtonText]}>+ Adicionar Médico</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.menuButton}
              onPress={() => {
                toggleMenu();
                navigation?.navigate('GerirMedicos');
              }}
            >
              <Text style={styles.menuText}>Gerir Médicos</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={[styles.menuButton, styles.addButton]}
              onPress={() => {
                toggleMenu();
                navigation?.navigate('AdicionarPaciente');
              }}
            >
              <Text style={[styles.menuText, styles.addButtonText]}>+ Adicionar Paciente</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.menuButton}
              onPress={() => {
                toggleMenu();
                navigation?.navigate('GerirPacientes');
              }}
            >
              <Text style={styles.menuText}>Gerir Pacientes</Text>
            </TouchableOpacity>

            {isSuperAdmin && (
              <TouchableOpacity 
                style={styles.menuButton}
                onPress={() => {
                  toggleMenu();
                  navigation?.navigate('GerirAdministradores');
                }}
              >
                <Text style={styles.menuText}>
                  Gerir Administradores
                </Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity 
              style={[styles.menuButton, styles.logoutButton]}
              onPress={async () => {
                toggleMenu();
                try {
                  await logoutAdmin();
                  navigation?.reset({
                    index: 0,
                    routes: [{ name: 'PerfilSelector' }],
                  });
                } catch (error) {
                  console.error('Erro ao fazer logout:', error);
                }
              }}
            >
              <Text style={[styles.menuText, styles.logoutText]}>Trocar Perfil</Text>
            </TouchableOpacity>

            <TouchableOpacity onPress={toggleMenu}>
              <Text style={styles.closeText}>Fechar</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#23395B",
  },
  header: {
    backgroundColor: "#AEEEEE",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 15,
    paddingVertical: 10,
  },
  logo: {
    width: 80,
    height: 80,
  },
  menuButtonTop: {
    flex: 1,
    alignItems: "center",
  },
  menuIcon: {
    fontSize: 30,
    color: "#000",
  },
  profileContainer: {
    alignItems: "center",
  },
  profilePic: {
    width: 80,
    height: 80,
    borderRadius: 50,
    borderWidth: 2,
    marginBottom: 4,
  },
  username: {
    color: "#000",
    fontSize: 12,
    fontWeight: "bold",
  },
  userLevel: {
    fontSize: 10,
    color: "#1565C0",
    fontWeight: "bold",
    marginTop: 2,
  },
  image: {
    flex: 1,
    width: "100%",
  },
  mainText: {
    position: "absolute",
    bottom: 60,
    left: 20,
    color: "#fff",
    fontSize: 18,
    fontWeight: "bold",
  },
  overlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,50,0.85)",
    justifyContent: "center",
    alignItems: "center",
  },
  menuBox: {
    width: "80%",
    alignItems: "center",
  },
  menuTitle: {
    color: "#AEEEEE",
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 25,
  },
  menuButton: {
    backgroundColor: "#AEEEEE",
    paddingVertical: 12,
    paddingHorizontal: 30,
    borderRadius: 30,
    width: "90%",
    alignItems: "center",
    marginBottom: 15,
  },
  addButton: {
    backgroundColor: "#4CAF50",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  menuText: {
    color: "#000",
    fontSize: 16,
    fontWeight: "bold",
    textTransform: "capitalize",
  },
  addButtonText: {
    color: "#fff",
    fontSize: 15,
    fontWeight: "bold",
    textTransform: "uppercase",
  },
  logoutButton: {
    backgroundColor: "#EF4444",
    marginTop: 20,
    borderRadius: 8,
  },
  logoutText: {
    color: "#fff",
    fontWeight: "bold",
  },
  footerContainer: {
    position: "absolute",
    bottom: 30,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  trocarPerfilButton: {
    backgroundColor: "rgba(239, 68, 68, 0.9)",
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 4,
  },
  trocarPerfilText: {
    color: "#fff",
    fontSize: 14,
    fontWeight: "600",
  },
  closeText: {
    color: "#AEEEEE",
    fontSize: 16,
    marginTop: 20,
  },
});