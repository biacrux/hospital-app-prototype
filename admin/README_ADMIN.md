# Sistema Administrativo Hospitalar - Documentação Técnica

Sistema completo de gestão administrativa com autenticação hierárquica, gestão de recursos hospitalares e interface integrada.

## Arquitetura do Sistema

### **Estrutura de Pastas**
```
admin/
├── services/                # Lógica de negócio e Firebase
│   ├── AdminAuthService.js         # Autenticação administrativa
│   ├── AdminMedicoService.js       # Gestão de médicos
│   ├── AdminPacienteService.js     # Gestão de pacientes  
│   └── AdminHospitalService.js     # Gestão hospitalar
├── login.js                 # Tela de login administrativo
├── Menu_initial.js          # Dashboard/menu principal
├── GerirAdministradores.js  # Gestão de administradores
├── Adicionar_Medico.js      # Criar novos médicos
├── Gerir_Medicos.js         # Listar/gerenciar médicos
├── Gerir_Pacientes.js       # Gestão de pacientes
├── configurar_Hospital.js   # Configuração hospitalar
├── GerirSecoes.js          # Gestão de seções
├── GerirLeitos.js          # Gestão de leitos
└── EstatisticasHospital.js  # Dashboard de estatísticas
```

## Sistema de Autenticação Hierárquica

### **AdminAuthService.js - Arquitetura Central**

**Conceito de Hierarquia:**
```javascript
// SUPERADMIN (Hardcoded)
const ADMIN_HARDCODED = {
  email: 'admin@hospital.com',
  senha: 'admin123',
  nivel: 'superadmin'
}

// ADMIN SECUNDÁRIO (Criado pelo superadmin)
adminSecundario = {
  email: 'usuario@hospital.com', 
  senha: 'gerada_automaticamente',
  nivel: 'admin',
  criadoPor: 'superadmin_uid'
}
```

### **Fluxo de Inicialização do Sistema**

```javascript
inicializarAdminSistema() → {
  // 1. VERIFICAR SE SUPERADMIN EXISTE
  adminQuery = query(collection("administradores"),
    where("email", "==", ADMIN_HARDCODED.email),
    where("nivel", "==", "superadmin"))
  
  if (adminNaoExiste) {
    // 2. CRIAR USUÁRIO NO FIREBASE AUTH
    createUserWithEmailAndPassword(
      ADMIN_HARDCODED.email, 
      ADMIN_HARDCODED.senha
    )
    
    // 3. CRIAR DOCUMENTO NO FIRESTORE
    setDoc(doc(db, "administradores", user.uid), {
      nome: "Administrador Principal",
      email: ADMIN_HARDCODED.email,
      nivel: "superadmin",
      tipo: "admin",
      ativo: true,
      criadoEm: serverTimestamp(),
      permissoes: TODAS_PERMISSOES
    })
  }
}
```

### **Sistema de Login Multi-nível**

```javascript
loginAdmin(email, senha) → {
  // 1. VERIFICAÇÃO DE SUPERADMIN
  if (email === ADMIN_HARDCODED.email) {
    if (senha === ADMIN_HARDCODED.senha) {
      // Login direto do superadmin
      userCredential = await signInWithEmailAndPassword(email, senha)
      return { success: true, nivel: "superadmin" }
    }
  }
  
  // 2. LOGIN FIREBASE AUTH (admins secundários)
  userCredential = await signInWithEmailAndPassword(email, senha)
  
  // 3. VERIFICAÇÃO NO FIRESTORE
  adminDoc = await getDoc(doc(db, "administradores", user.uid))
  
  // 4. VALIDAÇÕES
  if (!adminDoc.exists()) → ERRO_ADMIN_NAO_ENCONTRADO
  if (adminData.ativo === false) → ERRO_CONTA_DESATIVADA
  
  // 5. ATUALIZAÇÃO DO ÚLTIMO LOGIN
  updateDoc(adminRef, { ultimoLogin: serverTimestamp() })
  
  return { success: true, admin: adminData }
}
```

## Gestão de Administradores Secundários

### **Criação de Admin Secundário**

```javascript
criarAdminSecundario(email, nome, criadoPorUid) → {
  // 1. VERIFICAÇÃO DE PERMISSÕES
  adminSolicitante = await getCurrentAdmin()
  if (adminSolicitante.nivel !== "superadmin") {
    throw new Error("Apenas superadmin pode criar administradores")
  }
  
  // 2. VERIFICAÇÃO DE EMAIL EXISTENTE (Multi-coleção)
  emailExiste = await Promise.all([
    verificarEm_administradores(email),
    verificarEm_medicos(email),  
    verificarEm_pacientes(email)
  ])
  
  if (emailJaExiste) {
    throw new Error("Email já em uso no sistema")
  }
  
  // 3. GERAÇÃO DE SENHA TEMPORÁRIA
  senhaTemporaria = gerarSenhaAleatoria(12) // Ex: "aB3$mK9#pL2@"
  
  // 4. CRIAÇÃO NO FIREBASE AUTH
  userCredential = await createUserWithEmailAndPassword(email, senhaTemporaria)
  
  // 5. DOCUMENTO NO FIRESTORE
  adminData = {
    nome,
    email,
    uid: userCredential.user.uid,
    nivel: "admin",
    tipo: "admin", 
    ativo: true,
    senhaTemporaria,
    precisaTrocarSenha: true,
    criadoEm: serverTimestamp(),
    criadoPor: criadoPorUid,
    permissoes: PERMISSOES_ADMIN_SECUNDARIO
  }
  
  await setDoc(doc(db, "administradores", user.uid), adminData)
  
  return { success: true, senha: senhaTemporaria }
}
```

### **Sistema de Permissões**

```javascript
// DEFINIÇÃO DE PERMISSÕES
const PERMISSOES_SUPERADMIN = {
  gerirMedicos: true,
  gerirPacientes: true, 
  gerirAdministradores: true,  // EXCLUSIVO
  gerirHospital: true,
  configurarSistema: true,     // EXCLUSIVO
  visualizarEstatisticas: true,
  criarBackup: true            // EXCLUSIVO
}

const PERMISSOES_ADMIN_SECUNDARIO = {
  gerirMedicos: true,
  gerirPacientes: true,
  gerirAdministradores: false,  // BLOQUEADO
  gerirHospital: true,
  configurarSistema: false,     // BLOQUEADO  
  visualizarEstatisticas: true,
  criarBackup: false            // BLOQUEADO
}
```

## Gestão de Médicos

### **AdminMedicoService.js - Operações CRUD**

```javascript
// ESTRUTURA DE MÉDICO
medico = {
  nome: "Dr. João Silva",
  email: "joao@hospital.com",
  especializacao: "Cardiologia",
  servico: "Emergência", 
  telefone: "123456789",
  cedula: "CRM12345",
  uid: "firebase_uid",
  tipo: "medico",
  ativo: true,
  criadoEm: timestamp,
  criadoPor: "admin_uid"
}
```

### **Fluxo de Criação de Médico**

```javascript
criarMedico(dadosMedico) → {
  // 1. VALIDAÇÃO DE DADOS
  validarDadosMedico(dadosMedico) → {
    if (!nome || !email || !especializacao) {
      throw new Error("Campos obrigatórios faltando")
    }
    
    if (!emailValido(email)) {
      throw new Error("Email inválido")
    }
  }
  
  // 2. VERIFICAÇÃO DE EMAIL DUPLICADO
  medicoExistente = await buscarMedicoPorEmail(email)
  if (medicoExistente) {
    throw new Error("Email já cadastrado")
  }
  
  // 3. GERAÇÃO DE SENHA TEMPORÁRIA
  senhaTemporaria = gerarSenhaTemporaria() // Ex: "mEd9$kL2"
  
  // 4. CRIAÇÃO NO FIREBASE AUTH
  userCredential = await createUserWithEmailAndPassword(email, senhaTemporaria)
  
  // 5. SALVAMENTO NO FIRESTORE
  medicoCompleto = {
    ...dadosMedico,
    uid: userCredential.user.uid,
    ativo: true,
    criadoEm: serverTimestamp(),
    criadoPor: adminAtual.uid
  }
  
  await setDoc(doc(db, "medicos", user.uid), medicoCompleto)
  
  // 6. ENVIO DE EMAIL COM CREDENCIAIS
  await enviarEmailCredenciais(email, nome, senhaTemporaria)
  
  return { success: true, medico: medicoCompleto }
}
```

### **Sistema de Email (EmailJS)**

```javascript
// CONFIGURAÇÃO EMAILJS
const EMAIL_CONFIG = {
  serviceId: 'service_hospital',
  templateId: 'template_medico_credenciais',
  publicKey: 'public_key_emailjs'
}

enviarEmailCredenciais = async (email, nome, senha) => {
  templateParams = {
    nome_completo: nome,
    email_medico: email, 
    senha_temporaria: senha,
    link_sistema: "https://hospital-system.com/login",
    data_criacao: new Date().toLocaleDateString('pt-BR')
  }
  
  await emailjs.send(
    EMAIL_CONFIG.serviceId,
    EMAIL_CONFIG.templateId, 
    templateParams,
    EMAIL_CONFIG.publicKey
  )
}
```

## Gestão de Pacientes

### **AdminPacienteService.js - Sistema Completo**

```javascript
// BUSCA UNIFICADA EM MÚLTIPLAS COLEÇÕES
listarPacientes() → {
  // 1. BUSCAR EM AMBAS COLEÇÕES
  const [pacientesColecao, usuariosColecao] = await Promise.all([
    getDocs(collection(db, "pacientes")),
    getDocs(query(collection(db, "usuarios"), where("tipo", "==", "paciente")))
  ])
  
  // 2. COMBINAR E DEDPLICAR
  todosPacientes = [...pacientesColecao.docs, ...usuariosColecao.docs]
  pacientesUnicos = removerDuplicatas(todosPacientes, 'email')
  
  // 3. ENRIQUECER COM STATUS DE INTERNAMENTO
  pacientesComStatus = await Promise.all(
    pacientesUnicos.map(async (paciente) => {
      statusInternamento = await verificarStatusInternamento(paciente.uid)
      return { ...paciente, internado: statusInternamento.internado }
    })
  )
  
  return pacientesComStatus
}
```

### **Verificação de Status de Internamento**

```javascript
verificarStatusInternamento(pacienteUid) → {
  // Busca consulta ativa (internamento)
  consultaQuery = query(collection("consultas"),
    where("pacienteUid", "==", pacienteUid),
    where("status", "==", "internado"))
  
  consultaSnapshot = await getDocs(consultaQuery)
  
  if (!consultaSnapshot.empty) {
    consultaAtiva = consultaSnapshot.docs[0].data()
    return {
      internado: true,
      secao: consultaAtiva.secaoAtual,
      leito: consultaAtiva.leitoAtual,
      medico: consultaAtiva.medicoResponsavel,
      dataInternamento: consultaAtiva.dataInternamento
    }
  }
  
  return { internado: false }
}
```

## Gestão Hospitalar

### **AdminHospitalService.js - Infraestrutura Hospitalar**

**Hierarquia de Estrutura:**
```
Hospital
├── Configurações Gerais (nome, contato, etc.)
├── Seções (8 seções padrão)
│   ├── Seção 01 - Cardiologia
│   ├── Seção 02 - Neurologia
│   ├── Seção 03 - Pediatria
│   └── ... (até Seção 08)
└── Leitos (20 leitos por seção)
    ├── Leito 01, Leito 02, ... Leito 20
    └── Status: disponível | ocupado | inativo
```

### **Inicialização da Estrutura Hospitalar**

```javascript
inicializarConfiguracoesHospital() → {
  // 1. CONFIGURAÇÃO GERAL DO HOSPITAL
  hospitalConfig = {
    nome: "Hospital Regional",
    email: "contato@hospital.com",
    telefone: "(11) 1234-5678",
    endereco: "Rua da Saúde, 123",
    cidade: "São Paulo",
    totalSecoes: 8,
    totalLeitos: 160, // 8 seções × 20 leitos
    configuradoEm: serverTimestamp()
  }
  
  // 2. CRIAÇÃO DAS SEÇÕES PADRÃO
  secoesPadrao = [
    { nome: "Seção 01 - Cardiologia", especialidade: "Cardiologia" },
    { nome: "Seção 02 - Neurologia", especialidade: "Neurologia" },
    { nome: "Seção 03 - Pediatria", especialidade: "Pediatria" },
    { nome: "Seção 04 - Ortopedia", especialidade: "Ortopedia" },
    { nome: "Seção 05 - Ginecologia", especialidade: "Ginecologia" },
    { nome: "Seção 06 - UTI", especialidade: "Terapia Intensiva" },
    { nome: "Seção 07 - Cirurgia", especialidade: "Cirurgia" },
    { nome: "Seção 08 - Emergência", especialidade: "Emergência" }
  ]
  
  // 3. CRIAÇÃO DOS LEITOS (20 por seção)
  for (cada secao) {
    for (leito = 1; leito <= 20; leito++) {
      leitoData = {
        nome: `Leito ${leito.toString().padStart(2, '0')}`,
        secaoId: secao.id,
        status: "disponivel",
        equipamentos: [],
        observacoes: ""
      }
      
      await criarLeito(secao.id, leitoData)
    }
  }
}
```

### **Sistema de Controle de Ocupação**

```javascript
getEstatisticasOcupacao() → {
  // 1. CONSULTAS ATIVAS (INTERNAMENTOS)
  consultasAtivas = await getDocs(
    query(collection("consultas"), where("status", "==", "internado"))
  )
  
  // 2. MAPEAMENTO POR SEÇÃO
  ocupacaoPorSecao = {}
  
  consultasAtivas.forEach(consulta => {
    const { secaoAtual, leitoAtual } = consulta.data()
    
    if (!ocupacaoPorSecao[secaoAtual]) {
      ocupacaoPorSecao[secaoAtual] = {
        totalLeitos: 20,
        ocupados: 0,
        leitosOcupados: []
      }
    }
    
    ocupacaoPorSecao[secaoAtual].ocupados++
    ocupacaoPorSecao[secaoAtual].leitosOcupados.push(leitoAtual)
  })
  
  // 3. CÁLCULO DE ESTATÍSTICAS GERAIS
  const estatisticasGerais = {
    totalLeitos: 160,
    totalOcupados: consultasAtivas.size,
    totalDisponiveis: 160 - consultasAtivas.size,
    percentualOcupacao: ((consultasAtivas.size / 160) * 100).toFixed(1)
  }
  
  return { estatisticasGerais, ocupacaoPorSecao }
}
```

## Interfaces Administrativas

### **Menu_initial.js - Dashboard Principal**

**Carregamento de Dados do Admin:**
```javascript
useEffect(() => {
  carregarDadosAdmin()
}, [])

const carregarDadosAdmin = async () => {
  // 1. IDENTIFICAR ADMIN ATUAL
  const { adminAtual, isSuperAdmin } = await AdminAuthService.getCurrentAdmin()
  
  // 2. CARREGAR ESTATÍSTICAS DO SISTEMA
  const [estatisticasMedicos, estatisticasPacientes, estatisticasHospital] = 
    await Promise.all([
      AdminMedicoService.getEstatisticasMedicos(),
      AdminPacienteService.getEstatisticasPacientes(), 
      AdminHospitalService.getEstatisticasOcupacao()
    ])
  
  // 3. DEFINIR MENU BASEADO EM PERMISSÕES
  setMenuItems(gerarMenuPorPermissoes(adminAtual.permissoes))
}
```

**Menu Dinâmico por Permissões:**
```javascript
gerarMenuPorPermissoes(permissoes) → {
  const menuCompleto = [
    { 
      titulo: "Gerir Médicos", 
      tela: "GerirMedicos", 
      icon: "stethoscope",
      requerPermissao: "gerirMedicos" 
    },
    { 
      titulo: "Gerir Pacientes", 
      tela: "GerirPacientes", 
      icon: "users",
      requerPermissao: "gerirPacientes" 
    },
    { 
      titulo: "Gerir Hospital", 
      tela: "ConfigurarHospital", 
      icon: "hospital",
      requerPermissao: "gerirHospital" 
    },
    { 
      titulo: "Gerir Administradores", 
      tela: "GerirAdministradores", 
      icon: "user-shield",
      requerPermissao: "gerirAdministradores" // APENAS SUPERADMIN
    }
  ]
  
  return menuCompleto.filter(item => 
    permissoes[item.requerPermissao] === true
  )
}
```

### **Gerir_Pacientes.js - Interface Unificada**

**Funcionalidades Integradas:**
```javascript
// 1. LISTAGEM COM BUSCA E FILTROS
const [pacientes, setPacientes] = useState([])
const [filtroStatus, setFiltroStatus] = useState("todos")
const [termoBusca, setTermoBusca] = useState("")

// 2. FILTROS DINÂMICOS
const pacientesFiltrados = useMemo(() => {
  return pacientes.filter(paciente => {
    // Filtro por status
    const passaFiltroStatus = 
      filtroStatus === "todos" ||
      (filtroStatus === "ativos" && paciente.ativo) ||
      (filtroStatus === "internados" && paciente.internado) ||
      (filtroStatus === "inativos" && !paciente.ativo)
    
    // Busca por texto
    const passaBusca = 
      !termoBusca || 
      paciente.nome?.toLowerCase().includes(termoBusca.toLowerCase()) ||
      paciente.email?.toLowerCase().includes(termoBusca.toLowerCase()) ||
      paciente.numeroUtente?.includes(termoBusca)
    
    return passaFiltroStatus && passaBusca
  })
}, [pacientes, filtroStatus, termoBusca])
```

**Modal de Histórico Integrado:**
```javascript
const [modalHistorico, setModalHistorico] = useState(false)
const [pacienteSelecionado, setPacienteSelecionado] = useState(null)

const abrirHistoricoPaciente = async (paciente) => {
  // Carrega histórico completo do paciente
  const historico = await AdminPacienteService.getHistoricoPaciente(paciente.uid)
  
  setPacienteSelecionado({
    ...paciente,
    historico: {
      consultas: historico.consultas,
      internamentos: historico.internamentos,
      pedidos: historico.pedidos,
      estatisticas: historico.estatisticas
    }
  })
  
  setModalHistorico(true)
}
```

## Navegação e UX

### **Sistema de Navegação Unificado**

**Logo Clicável em Todas as Telas:**
```javascript
// Em cada tela administrativa
<TouchableOpacity onPress={() => navigation.navigate('MenuInitialAdmin')}>
  <Image source={logoHospital} style={styles.logo} />
</TouchableOpacity>
```

**Botões "Voltar" Padronizados:**
```javascript
const BotaoVoltar = ({ destino = "MenuInitialAdmin", titulo = "Voltar" }) => (
  <TouchableOpacity 
    style={styles.backButton} 
    onPress={() => navigation.navigate(destino)}
  >
    <Text style={styles.backButtonText}>← {titulo}</Text>
  </TouchableOpacity>
)
```

**Botão "Trocar Perfil" para Logout:**
```javascript
const handleTrocarPerfil = async () => {
  await AdminAuthService.logoutAdmin()
  navigation.reset({
    index: 0,
    routes: [{ name: 'PerfilSelector' }]
  })
}
```

## Tratamento de Erros e Validações

### **Sistema Robusto de Verificação de Email**

```javascript
verificarEmailExistente = async (email) => {
  // Busca em todas as coleções de usuários
  const [adminQuery, medicoQuery, pacienteQuery1, pacienteQuery2] = 
    await Promise.all([
      getDocs(query(collection("administradores"), where("email", "==", email))),
      getDocs(query(collection("medicos"), where("email", "==", email))),
      getDocs(query(collection("pacientes"), where("email", "==", email))),
      getDocs(query(collection("usuarios"), where("email", "==", email)))
    ])
  
  if (!adminQuery.empty) return { existe: true, tipo: "administrador" }
  if (!medicoQuery.empty) return { existe: true, tipo: "médico" }  
  if (!pacienteQuery1.empty) return { existe: true, tipo: "paciente" }
  if (!pacienteQuery2.empty) return { existe: true, tipo: "usuário" }
  
  return { existe: false }
}
```

### **Tratamento de Casos Extremos**

```javascript
// AUTO-CORREÇÃO DE DADOS INCONSISTENTES
const garantirConsistenciaDados = async () => {
  // 1. Médicos sem campo 'ativo'
  const medicosInconsistentes = await getDocs(
    query(collection("medicos"), where("ativo", "==", undefined))
  )
  
  for (const doc of medicosInconsistentes.docs) {
    await updateDoc(doc.ref, { ativo: true })
  }
  
  // 2. Administradores sem permissões
  const adminsIncompletos = await getDocs(
    query(collection("administradores"), where("permissoes", "==", undefined))
  )
  
  for (const doc of adminsIncompletos.docs) {
    const permissoes = doc.data().nivel === "superadmin" ? 
      PERMISSOES_SUPERADMIN : PERMISSOES_ADMIN_SECUNDARIO
    
    await updateDoc(doc.ref, { permissoes })
  }
}
```

## Performance e Otimização

### **Estratégias de Cache e Otimização**

```javascript
// 1. CACHE DE DADOS FREQUENTES
const cacheAdmin = new Map()
const cacheMedicos = new Map() 

getCurrentAdmin = async (forceRefresh = false) => {
  const cacheKey = 'currentAdmin'
  
  if (!forceRefresh && cacheAdmin.has(cacheKey)) {
    return cacheAdmin.get(cacheKey)
  }
  
  const adminData = await buscarDadosAdmin()
  cacheAdmin.set(cacheKey, adminData)
  
  return adminData
}

// 2. CARREGAMENTO PARALELO
carregarDashboard = async () => {
  const [estatisticasMedicos, estatisticasPacientes, ocupacaoHospital] = 
    await Promise.all([
      AdminMedicoService.getEstatisticas(),
      AdminPacienteService.getEstatisticas(),
      AdminHospitalService.getOcupacao()
    ])
  
  return { estatisticasMedicos, estatisticasPacientes, ocupacaoHospital }
}

// 3. DEBOUNCE EM BUSCAS
const debouncedSearch = useMemo(() => 
  debounce(searchFunction, 400), [])
```

## Integração com Outros Módulos

### **Interface com Sistema Médico**

```javascript
// Admin cria médico → Médico pode fazer login
criarMedico() → {
  // Admin: Cria usuário e envia credenciais
  // Médico: Recebe email, faz login, gerencia pacientes
}

// Admin ativa/desativa médico → Afeta login médico
atualizarStatusMedico(medicoUid, ativo) → {
  // Atualiza campo 'ativo' que é verificado no login médico
}
```

### **Interface com Sistema de Pacientes**

```javascript
// Admin visualiza todos os pacientes
// Pacientes são criados pelo sistema médico ou auto-cadastro
// Admin pode ativar/desativar contas de pacientes

getHistoricoPaciente() → {
  // Acesso completo ao histórico que o paciente vê parcialmente
}
```

### **Controle de Leitos Compartilhado**

```javascript
// Admin configura seções e leitos
// Médicos usam para internamentos
// Sistema verifica disponibilidade em tempo real
```

## Logs e Debugging

### **Sistema de Logs Estruturado**

```javascript
// LOGS PADRONIZADOS
console.log('=== ADMIN OPERATION START ===')
console.log('Admin:', adminAtual.nome, adminAtual.nivel)
console.log('Operation:', nomeOperacao)
console.log('Parameters:', parametros)
console.log('Timestamp:', new Date().toISOString())

// Execução da operação

console.log('Result:', resultado)
console.log('=== ADMIN OPERATION END ===')
```

Este sistema administrativo fornece controle completo sobre todos os aspectos do hospital, com segurança robusta, hierarquia de permissões clara e integração perfeita com os módulos médico e de pacientes.

## Coleções Firebase

### **administradores**
```javascript
{
  nome: "Administrador Principal",
  email: "admin@hospital.com", 
  uid: "firebase_uid",
  nivel: "superadmin" | "admin",
  tipo: "admin",
  ativo: true,
  criadoEm: serverTimestamp(),
  criadoPor: "superadmin_uid", // Para admins secundários
  ultimoLogin: serverTimestamp(),
  senhaTemporaria: "aB3$mK9#pL2@", // Para admins secundários
  precisaTrocarSenha: false,
  permissoes: {
    gerirMedicos: true,
    gerirPacientes: true,
    gerirHospital: true,
    gerirAdministradores: true, // Apenas superadmin
    configurarSistema: true,    // Apenas superadmin
    visualizarEstatisticas: true
  }
}
```

### **hospitalConfig**
```javascript
{
  nome: "Hospital Regional",
  email: "contato@hospital.com",
  telefone: "(11) 1234-5678", 
  endereco: "Rua da Saúde, 123",
  cidade: "São Paulo",
  totalSecoes: 8,
  totalLeitos: 160,
  configuradoEm: serverTimestamp(),
  configuradoPor: "admin_uid"
}
```

### **secoes**
```javascript
{
  nome: "Seção 01 - Cardiologia",
  descricao: "Seção especializada em cardiologia",
  especialidade: "Cardiologia", 
  capacidade: 20,
  status: "ativa",
  criadaEm: serverTimestamp(),
  criadaPor: "admin_uid"
}
```

### **leitos**
```javascript
{
  nome: "Leito 01",
  secaoId: "secao_id",
  status: "disponivel" | "ocupado" | "inativo",
  equipamentos: ["Monitor", "Respirador"],
  observacoes: "Leito com vista para jardim",
  criadoEm: serverTimestamp(),
  ultimaOcupacao: serverTimestamp()
}
```

## Credenciais de Acesso

### **Superadmin (Hardcoded)**
```
Email: admin@hospital.com
Senha: admin123
```

### **Como Criar Admin Secundário**
1. Login como superadmin
2. Menu → "Gerir Administradores"
3. Preencher nome e email
4. Sistema gera senha automaticamente
5. Admin secundário pode fazer login com as credenciais geradas

## Principais Fluxos de Uso

### **Fluxo de Login Administrativo**
```
login.js → {
  Input: email + senha
  
  Verificação: AdminAuthService.loginAdmin()
  
  Se superadmin:
    Verifica credenciais hardcoded
    Executa inicializarAdminSistema()
    
  Se admin secundário:
    Firebase Auth + verificação no Firestore
    
  Success: navigation.navigate('MenuInitialAdmin')
  Error: Exibe mensagem de erro
}
```

### **Fluxo de Criação de Médico**
```
Menu_initial.js → "Gerir Médicos" → Gerir_Medicos.js → "Adicionar Médico" → {
  
  Adicionar_Medico.js → {
    Input: dados do médico
    
    Validação: AdminMedicoService.validarDadosMedico()
    
    Process: AdminMedicoService.criarMedico() → {
      1. Verificar email duplicado
      2. Gerar senha temporária
      3. Criar usuário Firebase Auth
      4. Salvar no Firestore
      5. Enviar email com credenciais
    }
    
    Success: Médico criado + email enviado
  }
}
```

### **Fluxo de Gestão Hospitalar**
```
Menu_initial.js → "Gerir Hospital" → configurar_Hospital.js → {
  
  Opções:
  1. "Gerir Seções" → GerirSecoes.js → CRUD de seções
  2. "Gerir Leitos" → GerirLeitos.js → CRUD de leitos  
  3. "Estatísticas" → EstatisticasHospital.js → Dashboard ocupação
  
  Cada operação usa AdminHospitalService
}
```

## Validações e Regras de Negócio

### **Regras de Permissões**
- Superadmin: Todas as permissões
- Admin secundário: Todas exceto `gerirAdministradores` e `configurarSistema`
- Verificação em cada operação sensível

### **Validações de Email**
- Email único em todo o sistema (admins, médicos, pacientes)
- Verificação em 4 coleções diferentes
- Mensagens de erro específicas por tipo de conflito

### **Regras de Hospital**
- Máximo 8 seções padrão
- 20 leitos por seção
- Leito só pode ser deletado se não ocupado
- Seção só pode ser deletada se todos os leitos estiverem vazios

## Tratamento de Erros

### **Principais Erros e Soluções**

**"Email já em uso":**
```javascript
// Verifica em todas as coleções
const emailExiste = await verificarEmailExistente(email)
if (emailExiste.existe) {
  throw new Error(`Email já em uso como ${emailExiste.tipo}`)
}
```

**"Permissão negada":**
```javascript
// Verifica nível do admin
if (operacao === "criarAdmin" && adminAtual.nivel !== "superadmin") {
  throw new Error("Apenas superadmin pode criar administradores")
}
```

**"Dados inconsistentes":**
```javascript
// Auto-correção automática
await garantirConsistenciaDados()
```

## Performance e Otimização

### **Estratégias Implementadas**

**1. Cache de Dados Administrativos:**
```javascript
// Cache de sessão para dados do admin
const adminCache = new Map()
```

**2. Carregamento Paralelo:**
```javascript
// Dashboard carrega tudo em paralelo
const [medicos, pacientes, hospital] = await Promise.all([...])
```

**3. Queries Otimizadas:**
```javascript
// Evita índices complexos do Firebase
// Ordena no client-side quando necessário
```

**4. Debounce em Buscas:**
```javascript
// Busca de pacientes com debounce de 400ms
const debouncedSearch = useMemo(() => debounce(search, 400), [])
```

## Integração entre Sistemas

### **Admin ↔ Médico**
- Admin cria médicos → Médicos podem fazer login
- Admin ativa/desativa → Controla acesso médico
- Médicos usam estrutura criada pelo admin (seções/leitos)

### **Admin ↔ Paciente** 
- Admin visualiza todos os pacientes
- Pode ativar/desativar contas
- Acesso completo ao histórico

### **Admin ↔ Hospital**
- Configura estrutura física (seções/leitos)
- Monitora ocupação em tempo real
- Estatísticas centralizadas

Este sistema administrativo oferece controle total sobre o hospital com hierarquia segura, validações robustas e integração perfeita com todos os módulos do sistema.
