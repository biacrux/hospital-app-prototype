# Sistema de Pacientes - Documentacao Tecnica

Sistema completo para pacientes internados com acesso restrito a funcionalidades baseado em status de internamento.

## Arquitetura do Sistema

### **Estrutura de Pastas**
```
pacientes/
├── paginas_paciente/   # Telas da interface do paciente
│   ├── inicial.js      # Tela inicial/dashboard
│   ├── cadastro.js     # Registro de novos pacientes
│   ├── login2.js       # Tela de login
│   ├── mensagem_direta.js    # Chat com medico
│   ├── ocorrencias.js        # Fazer pedidos/solicitacoes  
│   ├── pedidos.js           # Nova interface de pedidos
│   ├── relatorios.js        # Relatorios medicos
│   ├── historico_clinico.js # Historico clinico completo
│   └── navbar2.js          # Menu de navegacao
└── services/          # Logica de negocio e Firebase
    ├── PacienteAuthService.js    # Autenticacao
    └── InternamentoService.js    # Controle de acesso
```

## Sistema de Autenticacao

### **PacienteAuthService.js - Gestao Completa de Pacientes**

**Arquitetura Multi-estrategia:**
```javascript
// ESTRATEGIA DE BUSCA ROBUSTA
getCurrentPaciente() → {
  // 1. Busca por UID do Firebase Auth
  user = getCurrentUser()
  pacienteDoc = await getDoc(doc(db, "pacientes", user.uid))
  
  // 2. Fallback: busca por email na colecao pacientes
  if (!pacienteDoc.exists()) {
    query(collection("pacientes"), where("email", "==", user.email))
  }
  
  // 3. Fallback: busca na colecao usuarios
  if (!found) {
    query(collection("usuarios"), where("email", "==", user.email))
  }
  
  // 4. Auto-correcao: cria registro basico se necessario
  if (!found) {
    criarRegistroBasico(user.uid, user.email)
  }
}
```

### **Login Multi-estrategia**

```javascript
loginPaciente(email, senha, numeroUtente?) → {
  // 1. AUTENTICACAO FIREBASE
  userCredential = await signInWithEmailAndPassword(email, senha)
  
  // 2. BUSCA DADOS - ESTRATEGIA MULTIPLA
  pacienteData = await buscarPacienteMultiEstrategia(user.uid, email)
  
  // 3. VERIFICACAO DE INTERNAMENTO
  internamentoData = await getDadosInternamento(pacienteData.uid)
  
  // 4. RETORNO COMPLETO
  return {
    success: true,
    paciente: pacienteData,
    internado: internamentoData.internado,
    dadosInternamento: internamentoData
  }
}
```

### **Cadastro/Completar Perfil**

```javascript
cadastrarPaciente(dadosFormulario) → {
  // 1. VERIFICACAO DE EXISTENCIA
  pacienteExistente = await verificarPacienteExistente(email, numeroUtente)
  
  if (pacienteExistente) {
    // COMPLETAR PERFIL EXISTENTE
    updateDoc(pacienteRef, novosdados)
  } else {
    // CRIAR NOVO PACIENTE
    senhaTemporaria = gerarSenhaTemporaria()
    
    // Cria usuario no Firebase Auth
    createUserWithEmailAndPassword(email, senhaTemporaria)
    
    // Salva dados no Firestore
    setDoc(doc(db, "pacientes", user.uid), dadosCompletos)
    
    // Envia credenciais por email
    enviarEmailCredenciais(email, nome, senhaTemporaria)
  }
}
```

## Sistema de Controle de Acesso

### **InternamentoService.js - Verificacao de Permissoes**

**Conceito Central:** Pacientes so tem acesso a funcionalidades se estiverem internados.

```javascript
// VERIFICACAO DE ACESSO
verificarAcessoFuncionalidade(pacienteUid, funcionalidade) → {
  // 1. Busca consulta ativa (internamento)
  consultaQuery = query(collection("consultas"),
    where("pacienteUid", "==", pacienteUid),
    where("status", "==", "internado"))
  
  if (consultasAtivas.empty) {
    return { 
      acesso: false, 
      motivo: "Paciente nao esta internado" 
    }
  }
  
  // 2. Funcionalidades disponiveis por tipo
  const funcionalidadesPermitidas = {
    "mensagens": consultaAtiva.exists,
    "pedidos": consultaAtiva.exists,
    "relatorios": consultaAtiva.exists,
    "historico": true // Sempre disponivel
  }
  
  return {
    acesso: funcionalidadesPermitidas[funcionalidade],
    consultaId: consultaAtiva.id,
    dadosInternamento: consultaAtiva.data()
  }
}
```

**Dados de Internamento:**
```javascript
getDadosInternamento(pacienteUid) → {
  return {
    internado: boolean,
    secaoAtual: "Secao 01 - Cardiologia",
    leitoAtual: "Leito 07", 
    medicoResponsavel: "UID do medico responsavel",
    dataInternamento: timestamp,
    consultaId: "ID da consulta ativa"
  }
}
```

## Interface e Navegacao

### **navbar2.js - Menu Principal do Paciente**

**Estrutura do Menu:**
```javascript
// ITENS DE MENU BASEADOS EM ACESSO
menuItems = [
  { 
    nome: "Mensagem Direta", 
    tela: "MensagemDiretaPaciente",
    requerInternamento: true 
  },
  { 
    nome: "Pedidos", 
    tela: "PedidosPaciente", 
    requerInternamento: true 
  },
  { 
    nome: "Relatorios", 
    tela: "RelatoriosPaciente",
    requerInternamento: true 
  },
  { 
    nome: "Historico Clinico", 
    tela: "HistoricoClinico",
    requerInternamento: false // Sempre acessivel
  }
]

// RENDERIZACAO CONDICIONAL
renderMenuItem(item) → {
  if (item.requerInternamento && !pacienteInternado) {
    return <MenuItemDesabilitado />
  } else {
    return <MenuItemAtivo onPress={() => navigate(item.tela)} />
  }
}
```

### **inicial.js - Dashboard do Paciente**

**Tela Principal com Controle de Acesso:**
```javascript
useEffect(() => {
  carregarDadosPaciente()
  verificarStatusInternamento()
}, [])

// DADOS DO DASHBOARD
const carregarDadosPaciente = async () => {
  paciente = await PacienteAuthService.getCurrentPaciente()
  internamento = await InternamentoService.getDadosInternamento(paciente.uid)
  
  setEstadoTela({
    pacienteNome: paciente.nome,
    internado: internamento.internado,
    secaoAtual: internamento.secaoAtual,
    leitoAtual: internamento.leitoAtual,
    medicoResponsavel: internamento.medicoResponsavel
  })
}
```

## Sistema de Mensagens (Lado Paciente)

### **mensagem_direta.js - Chat em Tempo Real**

**Arquitetura de Chat:**
```javascript
// CARREGAMENTO DA CONVERSA
useEffect(() => {
  carregarConversa()
}, [])

const carregarConversa = async () => {
  // 1. Verificar acesso
  acessoResult = await verificarAcessoFuncionalidade(pacienteUid, "mensagens")
  if (!acessoResult.acesso) → TELA_DE_ACESSO_RESTRITO
  
  // 2. Buscar mensagens da conversa
  mensagens = await MensagemService.getConversaPaciente(
    pacienteUid, 
    dadosInternamento.medicoResponsavel
  )
  
  // 3. Ordenar por data
  mensagensOrdenadas = mensagens.sort(ordenarPorData)
}

// ENVIO DE MENSAGEM
handleEnviarMensagem = async (texto) => {
  mensagemCompleta = {
    mensagem: texto,
    remetente: "paciente",
    remetenteUid: pacienteUid,
    destinatarioUid: medicoResponsavel,
    nomeRemetente: pacienteNome,
    emailRemetente: pacienteEmail,
    consultaId: internamentoAtual.consultaId,
    leitoAtual: internamentoAtual.leitoAtual,
    secaoAtual: internamentoAtual.secaoAtual,
    data: serverTimestamp()
  }
  
  await addDoc(collection(db, "mensagens"), mensagemCompleta)
  
  // FEEDBACK VISUAL (sem popup intrusivo)
  mostrarFeedbackSucesso() // Banner verde temporario
}
```

**Interface de Chat:**
```javascript
// RENDERIZACAO DE MENSAGENS
renderMensagem(mensagem) → {
  const ehMinhaMsg = mensagem.remetenteUid === pacienteUid
  
  return (
    <View style={[
      styles.mensagemContainer,
      ehMinhaMsg ? styles.minhaMensagem : styles.mensagemMedico
    ]}>
      <Text style={styles.remetenteNome}>
        {ehMinhaMsg ? "Voce" : `Dr. ${mensagem.nomeRemetente}`}
      </Text>
      <Text style={styles.mensagemTexto}>{mensagem.mensagem}</Text>
      <Text style={styles.mensagemHora}>
        {formatarHora(mensagem.data)}
      </Text>
    </View>
  )
}
```

## Sistema de Pedidos

### **pedidos.js - Interface de Solicitacoes**

**Estrutura da Tela:**
```javascript
// CATEGORIAS DE PEDIDOS
const categorias = [
  { value: "medicamento", label: "Medicamento", icon: "💊" },
  { value: "alimentacao", label: "Alimentacao", icon: "🍽️" },
  { value: "higiene", label: "Higiene", icon: "🧼" },
  { value: "transporte", label: "Transporte", icon: "🚐" },
  { value: "outros", label: "Outros", icon: "📋" }
]

// NIVEIS DE PRIORIDADE
const prioridades = [
  { value: "baixa", label: "Baixa", color: "#10B981" },
  { value: "normal", label: "Normal", color: "#F59E0B" },
  { value: "alta", label: "Alta", color: "#EF4444" },
  { value: "urgente", label: "Urgente", color: "#DC2626" }
]
```

**Fluxo de Criacao de Pedido:**
```javascript
handleEnviarPedido = async () => {
  // 1. VALIDACAO DE ACESSO
  acessoResult = await verificarAcessoFuncionalidade(pacienteUid, "pedidos")
  
  // 2. BUSCA DADOS DO INTERNAMENTO
  internamento = await getDadosInternamento(pacienteUid)
  
  // 3. CRIACAO DO PEDIDO
  pedidoData = {
    pacienteUid,
    internamentoId: internamento.consultaId,
    categoria: categoriaSelecionada,
    prioridade: prioridadeSelecionada, 
    descricao: textoPedido,
    status: "pendente",
    criadoEm: new Date(),
    medicoResponsavel: internamento.medicoResponsavel
  }
  
  await PedidosService.criarPedidoPaciente(pedidoData)
}
```

## Sistema de Historico Clinico

### **historico_clinico.js - Interface Tabbed**

**Estrutura de Abas:**
```javascript
const abas = [
  { id: "resumo", nome: "Resumo" },
  { id: "internamentos", nome: "Internamentos" }, 
  { id: "pedidos", nome: "Pedidos" }
]

// CONTEUDO POR ABA
switch(abaSelecionada) {
  case "resumo":
    return <ResumoInternamentos />
  case "internamentos": 
    return <ListaCompletaInternamentos />
  case "pedidos":
    return <HistoricoPedidos />
}
```

**Carregamento de Dados:**
```javascript
carregarDadosHistorico = async () => {
  const paciente = await getCurrentPaciente()
  
  // BUSCAR TODAS AS CONSULTAS
  consultasQuery = query(collection("consultas"),
    where("pacienteUid", "==", paciente.uid))
  consultas = await getDocs(consultasQuery)
  
  // BUSCAR TODOS OS PEDIDOS
  pedidosQuery = query(collection("pedidos"),
    where("pacienteUid", "==", paciente.uid))
  pedidos = await getDocs(pedidosQuery)
  
  // ENRIQUECER COM DADOS DE MEDICOS
  consultasComMedicos = await Promise.all(
    consultas.map(async (consulta) => {
      medico = await buscarDadosMedico(consulta.medicoResponsavel)
      return { ...consulta, medicoNome: medico.nome }
    })
  )
  
  // ORDENACAO CLIENT-SIDE
  consultasOrdenadas = consultasComMedicos.sort(ordenarPorData)
}
```

## Sistema de Controle de Acesso

### **Conceito Central: Acesso Baseado em Internamento**

```javascript
// MIDDLEWARE DE ACESSO EM CADA TELA
useEffect(() => {
  verificarAcessoTela()
}, [])

const verificarAcessoTela = async () => {
  const acesso = await InternamentoService.verificarAcessoFuncionalidade(
    pacienteUid, 
    nomeFuncionalidade
  )
  
  if (!acesso.acesso) {
    // EXIBE TELA DE ACESSO RESTRITO
    setAcessoNegado(true)
    setMotivoNegacao(acesso.motivo)
  } else {
    // CARREGA DADOS DA FUNCIONALIDADE
    setDadosInternamento(acesso.dadosInternamento)
    carregarDadosFuncionalidade()
  }
}
```

### **Telas com Controle de Acesso**

**1. Mensagem Direta**
```javascript
// VERIFICACAO: Paciente deve estar internado
acesso = await verificarAcessoFuncionalidade(pacienteUid, "mensagens")

if (acesso.acesso) {
  // Carrega conversa com medico responsavel
  medicoResponsavel = acesso.dadosInternamento.medicoResponsavel
  conversa = await getConversaPaciente(pacienteUid, medicoResponsavel)
} else {
  // Exibe: "Acesso Restrito - Voce precisa estar internado"
}
```

**2. Sistema de Pedidos**
```javascript
// VERIFICACAO: Paciente deve estar internado
acesso = await verificarAcessoFuncionalidade(pacienteUid, "pedidos")

if (acesso.acesso) {
  // Interface completa de pedidos
  consultaId = acesso.dadosInternamento.consultaId
  medicoResponsavel = acesso.dadosInternamento.medicoResponsavel
} else {
  // Bloqueia acesso a funcionalidade
}
```

**3. Relatorios**
```javascript
// VERIFICACAO: Paciente deve estar internado  
acesso = await verificarAcessoFuncionalidade(pacienteUid, "relatorios")

if (acesso.acesso) {
  // Mostra relatorios do internamento atual
  consultasQuery = query(collection("consultas"),
    where("pacienteUid", "==", pacienteUid),
    where("status", "==", "internado"))
} else {
  // Acesso negado
}
```

## Integracao com Sistema Medico

### **Estrutura de Dados Compartilhada**

**Colecao `consultas` (compartilhada com medicos):**
```javascript
consulta = {
  pacienteUid: "UID do paciente",
  medicoResponsavel: "UID do medico responsavel",
  status: "internado" | "finalizado" | "em_andamento",
  secaoAtual: "Secao 01 - Cardiologia",
  leitoAtual: "Leito 07",
  servicoNecessario: "Cardiologia",
  observacoes: "Observacoes medicas",
  dataInternamento: timestamp,
  dataCriacao: timestamp
}
```

**Colecao `mensagens` (compartilhada com medicos):**
```javascript
mensagem = {
  pacienteUid: "UID do paciente",
  remetente: "paciente" | "medico",
  remetenteUid: "UID de quem enviou",
  destinatarioUid: "UID de quem recebe",
  mensagem: "Texto da mensagem",
  consultaId: "ID do internamento",
  leitoAtual: "Leito atual do paciente",
  secaoAtual: "Secao atual do paciente",
  data: serverTimestamp()
}
```

## Fluxos de Tela Principais

### **Fluxo de Login**
```
login2.js → {
  Input: email + senha (numeroUtente opcional)
  
  Process: PacienteAuthService.loginPaciente()
  
  Success: navigation.reset(['inicial.js'])
  Error: Alert com mensagem de erro
}
```

### **Fluxo do Dashboard**
```
inicial.js → {
  Load: getCurrentPaciente() + getDadosInternamento()
  
  Display: {
    Nome do paciente,
    Status de internamento,
    Localizacao atual (se internado),
    Medico responsavel (se internado)
  }
  
  Actions: {
    Botao "Sair da Conta" → volta ao PerfilSelector
  }
}
```

### **Fluxo de Mensagens**
```
navbar2.js → "Mensagem Direta" → mensagem_direta.js → {
  
  1. VERIFICACAO DE ACESSO
  verificarAcessoFuncionalidade(pacienteUid, "mensagens")
  
  2. CARREGAMENTO DA CONVERSA
  if (acessoPermitido) {
    getConversaPaciente(pacienteUid, medicoResponsavel)
    renderizarHistoricoCompleto()
  }
  
  3. ENVIO DE MENSAGENS
  handleEnviarMensagem() → {
    Valida texto nao vazio
    Monta objeto completo da mensagem
    Salva no Firebase
    Recarrega conversa
    Feedback visual discreto
  }
}
```

### **Fluxo de Pedidos**
```
navbar2.js → "Pedidos" → pedidos.js → {
  
  1. VERIFICACAO DE ACESSO
  verificarAcessoFuncionalidade(pacienteUid, "pedidos") 
  
  2. INTERFACE DUPLA
  - Formulario para novo pedido (categoria + prioridade + descricao)
  - Lista de pedidos anteriores com status
  
  3. CRIACAO DE PEDIDO
  handleEnviarPedido() → {
    Valida campos obrigatorios
    Busca dados de internamento
    Cria pedido vinculado ao medico responsavel
    Atualiza lista de pedidos
  }
  
  4. ACOMPANHAMENTO
  - Status: pendente → lido → em_andamento → atendido/rejeitado
  - Resposta do medico (quando disponivel)
  - Historico completo de pedidos
}
```

## Tratamento de Estados de Carregamento

### **Padrao de Loading States**

```javascript
// ESTADO PADRAO
const [loading, setLoading] = useState(true)
const [dados, setDados] = useState(null)
const [erro, setErro] = useState(null)

// CARREGAMENTO
const carregarDados = async () => {
  try {
    setLoading(true)
    setErro(null)
    
    const resultado = await serviceFetch()
    
    if (resultado.success) {
      setDados(resultado.dados)
    } else {
      setErro(resultado.error)
    }
  } catch (error) {
    setErro(error.message)
  } finally {
    setLoading(false)
  }
}

// RENDERIZACAO CONDICIONAL
if (loading) return <LoadingSpinner />
if (erro) return <TelaErro mensagem={erro} />
if (!dados) return <TelaVazia />
return <InterfacePrincipal dados={dados} />
```

## Feedback Visual e UX

### **Sistema de Feedback Discreto**

```javascript
// SUBSTITUICAO DE POPUPS INTRUSIVOS
// Antes: Alert.alert("Mensagem enviada!")
// Agora: Banner temporario + feedback no botao

mostrarFeedbackSucesso = () => {
  // 1. Banner verde temporario
  setBannerSucesso(true)
  setTimeout(() => setBannerSucesso(false), 2000)
  
  // 2. Feedback visual no botao
  setButtonFeedback("Enviado!")
  setTimeout(() => setButtonFeedback("Enviar"), 1500)
  
  // 3. Vibracao/haptic feedback (mobile)
  if (Platform.OS !== 'web') {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light)
  }
}
```

### **Botoes de Logout Discretos**

```javascript
// LOCALIZACAO E ESTILO
logoutButton = {
  position: "absolute",
  bottom: 20,
  alignSelf: "center",
  backgroundColor: "rgba(239, 68, 68, 0.8)", // Semi-transparente
  paddingHorizontal: 20,
  paddingVertical: 8,
  borderRadius: 15,
  shadowOpacity: 0.3
}

// ACAO DE LOGOUT
handleLogout = async () => {
  await PacienteAuthService.logoutPaciente()
  navigation.reset({
    index: 0,
    routes: [{ name: 'PerfilSelector' }]
  })
}
```

## Validacoes e Tratamento de Erros

### **Validacao de Login Flexivel**

```javascript
// LOGIN SEM NUMERO DE UTENTE
if (!numeroUtente) {
  // Tentativa apenas com email + senha
  loginResult = await signInWithEmailAndPassword(email, senha)
  // Busca dados por email em multiplas colecoes
}

// FALLBACKS PARA DADOS FALTANTES
if (!pacienteData.nome) {
  pacienteData.nome = pacienteData.nomeCompleto || "Nome nao informado"
}

if (!pacienteData.telefone && pacienteData.tel) {
  pacienteData.telefone = pacienteData.tel
}
```

### **Auto-correcao de Dados**

```javascript
// CRIACAO DE REGISTRO BASICO QUANDO NECESSARIO
const autoCorrigirDadosPaciente = async (user) => {
  const registroBasico = {
    uid: user.uid,
    email: user.email,
    nome: user.email.split('@')[0], // Nome temporario
    tipo: "paciente",
    ativo: true,
    criadoAutomaticamente: true,
    dataCorrecao: new Date()
  }
  
  await setDoc(doc(db, "pacientes", user.uid), registroBasico)
}
```

## Integracao com Sistema de Email

### **EmailJS para Credenciais**

```javascript
// CONFIGURACAO EMAILJS
const emailjsConfig = {
  serviceId: 'service_0bm2swk',
  templateId: 'template_v2b9bii',  
  publicKey: 'TxuiIK09NoSGUXtfi'
}

// ENVIO DE CREDENCIAIS
enviarEmailCredenciais = async (email, nome, senha) => {
  templateParams = {
    email: email,
    nome_completo: nome,
    email_paciente: email,
    senha_temporaria: senha
  }
  
  await emailjs.send(
    emailjsConfig.serviceId,
    emailjsConfig.templateId,
    templateParams,
    emailjsConfig.publicKey
  )
}
```

## Queries Firebase Otimizadas

### **Estrategia Anti-indice**

```javascript
// PROBLEMA COMUM: Firebase Index Errors
// query(collection("consultas"),
//   where("pacienteUid", "==", uid),
//   orderBy("data", "desc")) ← Requer indice composto

// SOLUCAO: Client-side Sorting
const buscarConsultasOrdenadas = async (pacienteUid) => {
  // Query simples sem orderBy
  const consultasQuery = query(collection("consultas"),
    where("pacienteUid", "==", pacienteUid))
  
  const snapshot = await getDocs(consultasQuery)
  const consultas = snapshot.docs.map(doc => ({
    id: doc.id,
    ...doc.data()
  }))
  
  // Ordenacao no JavaScript
  consultas.sort((a, b) => {
    const dataA = a.dataCriacao?.seconds || 0
    const dataB = b.dataCriacao?.seconds || 0
    return dataB - dataA // Mais recente primeiro
  })
  
  return consultas
}
```

## Responsividade e Experiencia Mobile

### **Adaptacao para Diferentes Plataformas**

```javascript
import { Platform, Dimensions } from 'react-native'

// DETECCAO DE PLATAFORMA
const isWeb = Platform.OS === 'web'
const isMobile = Platform.OS === 'ios' || Platform.OS === 'android'

// ESTILOS ADAPTATIVOS
const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingTop: Platform.OS === 'web' ? 0 : StatusBar.currentHeight
  },
  
  input: {
    ...inputBase,
    fontSize: Platform.OS === 'web' ? 16 : 18, // Evita zoom no iOS
  }
})

// DIMENSOES DINAMICAS
const { width, height } = Dimensions.get('window')
const isLargeScreen = width > 600

const cardWidth = isLargeScreen ? '45%' : '90%'
```

## Estados de Erro e Recuperacao

### **Tratamento Robusto de Falhas**

```javascript
// PADRAO DE ERRO RECOVERY
const executeWithRetry = async (operation, maxRetries = 3) => {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation()
    } catch (error) {
      console.log(`Tentativa ${attempt} falhou:`, error.message)
      
      if (attempt === maxRetries) {
        // Ultimo attempt - propaga erro
        throw error
      }
      
      // Wait before retry (exponential backoff)
      await new Promise(resolve => 
        setTimeout(resolve, Math.pow(2, attempt) * 1000))
    }
  }
}

// USO PRATICO
const carregarMensagens = () => executeWithRetry(async () => {
  return await MensagemService.getConversaPaciente(pacienteUid, medicoUid)
})
```

## Performance e Otimizacao

### **Estrategias de Otimizacao**

```javascript
// 1. MEMOIZACAO DE COMPONENTES PESADOS
const MensagemItem = React.memo(({ mensagem }) => {
  return <RenderMensagem mensagem={mensagem} />
})

// 2. CARREGAMENTO LAZY DE DADOS
const [dadosCarregados, setDadosCarregados] = useState(false)

useEffect(() => {
  // Carrega dados apenas quando tela fica visivel
  const unsubscribe = navigation.addListener('focus', () => {
    if (!dadosCarregados) {
      carregarDados()
      setDadosCarregados(true)
    }
  })
  
  return unsubscribe
}, [])

// 3. DEBOUNCE EM BUSCAS
const debouncedSearch = useMemo(() => 
  debounce(searchFunction, 500), [])

// 4. CACHE DE DADOS DE SESSAO
// Mantem dados do paciente em contexto global
// Evita re-fetch a cada navegacao
```

## Testes e Debug

### **Sistema de Logs Estruturado**

```javascript
// LOGS PADRONIZADOS
console.log('=== INICIO OPERACAO ===')
console.log('Parametros:', parametros)
console.log('Resultado:', resultado)
console.log('=== FIM OPERACAO ===')

// LOGS CONDICIONAIS (removidos em producao)
const DEBUG_MODE = __DEV__ && false

if (DEBUG_MODE) {
  console.log('Debug info:', debugData)
}
```

Este sistema de pacientes oferece uma experiencia segura e controlada, garantindo que apenas pacientes internados tenham acesso as funcionalidades criticas, com multiplos fallbacks para robustez e integracao perfeita com o sistema medico.


