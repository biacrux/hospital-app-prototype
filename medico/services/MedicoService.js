import {
    collection,
    getDocs,
    doc,
    getDoc,
    updateDoc,
    addDoc,
    query,
    where,
    orderBy,
    limit,
  } from "firebase/firestore";
  import { db } from "../../firebase";
  
  // 1. BUSCAR PACIENTES DO MÉDICO
  export const getPacientesDoMedico = async (medicoId) => {
    try {
      const q = query(
        collection(db, "pacientes"),
        where("medicoResponsavel", "==", medicoId),
        orderBy("dataCriacao", "desc")
      );
  
      const querySnapshot = await getDocs(q);
      const pacientes = [];
  
      querySnapshot.forEach((doc) => {
        pacientes.push({
          id: doc.id,
          ...doc.data(),
        });
      });
  
      return {
        success: true,
        data: pacientes,
      };
    } catch (error) {
      return {
        success: false,
        error: "Erro ao buscar pacientes",
      };
    }
  };
  
  // 2. BUSCAR PACIENTE ESPECÍFICO
  export const getPacienteById = async (pacienteId) => {
    try {
      const docRef = doc(db, "pacientes", pacienteId);
      const docSnap = await getDoc(docRef);
  
      if (docSnap.exists()) {
        return {
          success: true,
          data: {
            id: docSnap.id,
            ...docSnap.data(),
          },
        };
      } else {
        return {
          success: false,
          error: "Paciente não encontrado",
        };
      }
    } catch (error) {
      return {
        success: false,
        error: "Erro ao buscar dados do paciente",
      };
    }
  };
  
  // 3. HISTÓRICO DE CONSULTAS
  export const getHistoricoPaciente = async (pacienteId) => {
    try {
      const q = query(
        collection(db, "consultas"),
        where("pacienteId", "==", pacienteId),
        orderBy("data", "desc"),
        limit(10)
      );
  
      const querySnapshot = await getDocs(q);
      const historico = [];
  
      querySnapshot.forEach((doc) => {
        historico.push({
          id: doc.id,
          ...doc.data(),
        });
      });
  
      return {
        success: true,
        data: historico,
      };
    } catch (error) {
      return {
        success: false,
        error: "Erro ao buscar histórico",
      };
    }
  };
  
  // 4. ADICIONAR NOVA CONSULTA
  export const adicionarConsulta = async (dadosConsulta) => {
    try {
      const docRef = await addDoc(collection(db, "consultas"), {
        ...dadosConsulta,
        data: new Date(),
        status: "realizada",
      });
  
      return {
        success: true,
        id: docRef.id,
      };
    } catch (error) {
      return {
        success: false,
        error: "Erro ao salvar consulta",
      };
    }
  };
  
  // 5. ATUALIZAR STATUS DO PACIENTE
  export const atualizarStatusPaciente = async (pacienteId, novoStatus) => {
    try {
      const docRef = doc(db, "pacientes", pacienteId);
      await updateDoc(docRef, {
        status: novoStatus,
        ultimaAtualizacao: new Date(),
      });
  
      return {
        success: true,
      };
    } catch (error) {
      return {
        success: false,
        error: "Erro ao atualizar status",
      };
    }
  };