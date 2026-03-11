# Sistema Medico - Documentacao Tecnica

Sistema completo de gestao medica com autenticacao, mensagens, internamentos e controle de leitos.

## Arquitetura do Sistema

### **Estrutura de Pastas**
```
medico/
├── components/          # Componentes reutilizaveis
│   └── AutoCompletePaciente.js
├── paginas_medico/     # Telas da interface medica
│   ├── HomeScreen.js
│   ├── LoginScreen.js
│   ├── MensagensMedicoScreen.js
│   ├── ConversaMensagemScreen.js
│   ├── PreEntradaScreen.js
│   ├── GerirEntradasComplexaScreen.js
│   ├── ValidarInternamentoScreen.js
│   ├── PacientesInternadosScreen.js
│   ├── PerfilPacienteScreen.js
│   └── GerirPedidosScreen.js
└── services/           # Logica de negocio e Firebase
    ├── AuthService.js
    ├── MensagemService.js
    ├── PreEntradaService.js
    ├── ConsultaService.js
    ├── PacienteService.js
    ├── PedidosService.js
    └── LeitoService.js
```

## Fluxo de Autenticacao

### **AuthService.js - Gestao de Login Medico**

```javascript
// 1. LOGIN MEDICO
loginMedico(email, senha) → {
  // Autentica no Firebase Auth
  signInWithEmailAndPassword(auth, email, senha)
  
  // Busca dados do medico no Firestore
  getDoc(doc(db, "medicos", user.uid))
  
  // Verifica se medico esta ativo
  if (medicoData.ativo === false) → ERRO
  
  // Auto-correcao: define ativo=true se undefined
  garantirCampoAtivo(user.uid)
  
  // Retorna dados completos do medico
  return { success: true, medico: medicoData }
}
```

**Fluxo de Dados:**
1. **Input:** Email + Senha na tela `LoginScreen.js`
2. **Processo:** Validacao no Firebase Auth + busca no Firestore
3. **Output:** Dados do medico ou mensagem de erro
4. **Navegacao:** Se sucesso → `HomeScreen.js`

### **Gestao de Campo "Ativo"**
```javascript
garantirCampoAtivo(medicoUid) → {
  // Se campo 'ativo' nao existe ou e undefined
  // Automaticamente define como true
  updateDoc(doc(db, "medicos", medicoUid), { ativo: true })
}
```

## Sistema de Mensagens

### **Arquitetura de Mensagens**

**Colecao Firebase: `mensagens`**
```javascript
{
  mensagem: "Texto da mensagem",
  remetente: "medico" | "paciente",
  remetenteUid: "UID do remetente",
  destinatarioUid: "UID do destinatario", 
  nomeRemetente: "Nome do remetente",
  emailRemetente: "Email do remetente",
  pacienteUid: "UID do paciente",
  consultaId: "ID da consulta/internamento",
  leitoAtual: "Leito 01",
  secaoAtual: "Secao 01 - Cardiologia",
  data: serverTimestamp(),
  lida: false,
  status: "enviada"
}
```

### **MensagemService.js - Fluxo Completo**

**1. Buscar Conversas do Medico:**
```javascript
getMensagensDoMedico(medicoUid) → {
  // Busca mensagens RECEBIDAS (medico como destinatario)
  query(collection("mensagens"), 
    where("destinatarioUid", "==", medicoUid))
  
  // Busca mensagens ENVIADAS (medico como remetente)  
  query(collection("mensagens"), 
    where("remetenteUid", "==", medicoUid))
  
  // Agrupa por paciente e remove duplicatas
  // Ordena por data (cliente-side para evitar indice Firebase)
  return conversasAgrupadas
}
```

**2. Buscar Conversa Especifica:**
```javascript
getConversaPaciente(pacienteUid, medicoUid) → {
  // Mensagens paciente→medico
  query(collection("mensagens"), 
    where("pacienteUid", "==", pacienteUid),
    where("remetenteUid", "==", pacienteUid),
    where("destinatarioUid", "==", medicoUid))
  
  // Mensagens medico→paciente  
  query(collection("mensagens"),
    where("pacienteUid", "==", pacienteUid),
    where("remetenteUid", "==", medicoUid),
    where("destinatarioUid", "==", pacienteUid))
  
  // Combina e ordena cronologicamente
  return mensagensCompletas
}
```

**3. Enviar Resposta:**
```javascript
enviarRespostaMedico(mensagemData) → {
  // Adiciona campos obrigatorios
  mensagemData.remetente = "medico"
  mensagemData.remetenteUid = medicoUid
  mensagemData.destinatarioUid = pacienteUid
  mensagemData.data = serverTimestamp()
  
  // Salva no Firestore
  addDoc(collection(db, "mensagens"), mensagemData)
}
```

### **ConversaMensagemScreen.js - Interface de Chat**

**Fluxo da Tela:**
```javascript
useEffect → {
  // 1. Carrega dados do medico atual
  getCurrentMedico() → medicoAtual
  
  // 2. Extrai parametros da navegacao
  route.params → { pacienteUid, medicoUid, pacienteNome }
  
  // 3. Carrega historico da conversa
  getConversaPaciente(pacienteUid, medicoUid) → mensagens[]
  
  // 4. Identifica remetente de cada mensagem
  identificarRemetente(mensagem, medicoAtual) → "medico" | "paciente"
}

handleEnviarMensagem → {
  // Monta objeto da mensagem com todos os campos
  // Envia via MensagemService.enviarRespostaMedico()
  // Recarrega conversa para mostrar nova mensagem
}
```

## Sistema de Pre-entrada e Internamentos

### **Fluxo de Pre-entrada de Pacientes**

**PreEntradaService.js - Logica Central:**

```javascript
criarPreEntrada(dadosFormulario) → {
  // 1. VERIFICACAO DE PACIENTE EXISTENTE
  verificarPacienteExistente(email) → {
    // Busca em "pacientes" e "usuarios"
    if (encontrado) → ATUALIZAR dados existentes
    else → CRIAR novo paciente
  }
  
  // 2. CRIACAO INTELIGENTE DE USUARIO
  if (pacienteNovo && emailInformado) {
    // Cria usuario Firebase Auth
    createUserWithEmailAndPassword(email, senhaTemporaria)
    // Envia credenciais por email
    enviarEmailCredenciais(email, nome, senha)
  }
  else {
    // Usuario criado posteriormente na validacao
    usuarioJaCriado = false
  }
  
  // 3. SALVAMENTO DA PRE-ENTRADA
  addDoc(collection(db, "preEntradas"), {
    ...dadosFormulario,
    status: "aguardando_validacao",
    emergencia: !cpf || !email,
    pacienteExistia: pacienteEncontrado,
    usuarioJaCriado: !!emailInformado
  })
}
```

### **AutoCompletePaciente.js - Busca Inteligente**

**Componente de Autocompletar:**
```javascript
// INTEGRACAO COM PacienteService
buscarPacientesDisponiveis(termoBusca) → {
  // Busca pacientes NAO INTERNADOS
  query(collection("pacientes"), 
    where("nome", ">=", termoBusca))
  
  // Filtra apenas pacientes livres
  pacientes.filter(p => !estaInternado(p))
}

// INTERFACE REATIVA
onChangeText(texto) → {
  // Debounce de 300ms para otimizar
  setTimeout(() => buscarSugestoes(texto), 300)
}

onSelect(paciente) → {
  // Auto-preenche formulario com dados existentes
  formatarDadosParaFormulario(paciente)
}
```

### **ValidarInternamentoScreen.js - Controle de Leitos**

**Integracao com LeitoService:**
```javascript
carregarLeitosDisponiveis(secao) → {
  // 1. VERIFICACAO DE DISPONIBILIDADE
  getLeitosDisponiveisPorSecao(secao) → {
    // Busca todos os leitos (1-20)
    // Verifica ocupacao via consultas ativas
    // Retorna apenas leitos disponiveis
  }
  
  // 2. VALIDACAO PRE-INTERNAMENTO
  validarInternamentoPossivel(secao, leito) → {
    verificarLeitoOcupado(secao, leito)
    return { disponivel: boolean, motivo?: string }
  }
}

validarInternamento() → {
  // So permite validacao se leito disponivel
  if (!leitoDisponivel) → BLOQUEIA validacao
  
  // Cria consulta com status "internado"
  // Atualiza pre-entrada como "validada"
  // Remove da lista de pendentes
}
```

## Sistema de Controle de Leitos

### **LeitoService.js - Arquitetura de Ocupacao**

```javascript
// ESTRUTURA DE DADOS
consulta = {
  pacienteUid: "UID do paciente",
  status: "internado" | "finalizado" | "em_andamento",
  secaoAtual: "Secao 01 - Cardiologia", 
  leitoAtual: "Leito 07",
  medicoResponsavel: "UID do medico",
  dataInternamento: timestamp
}
```

**Verificacao de Ocupacao:**
```javascript
verificarLeitoOcupado(secao, leito) → {
  // Query Firebase para consultas ativas
  query(collection("consultas"),
    where("status", "==", "internado"),
    where("secaoAtual", "==", secao),
    where("leitoAtual", "==", leito))
  
  if (querySnapshot.empty) {
    return { ocupado: false, disponivel: true }
  } else {
    return { 
      ocupado: true, 
      paciente: dadosPacienteOcupante 
    }
  }
}
```

**Mapa de Ocupacao Completo:**
```javascript
getMapaOcupacaoCompleto() → {
  // Para cada secao padrao (8 secoes)
  secoes.forEach(secao => {
    getLeitosDisponiveisPorSecao(secao)
    calcularEstatisticas(secao)
  })
  
  // Retorna mapa completo com:
  return {
    mapaOcupacao: {}, // Por secao
    resumo: {
      totalOcupados,
      totalDisponiveis,
      percentualOcupacao
    }
  }
}
```

## Sistema de Pedidos

### **PedidosService.js - Gestao de Solicitacoes**

**Estrutura de Pedido:**
```javascript
pedido = {
  pacienteUid: "UID do paciente",
  internamentoId: "ID da consulta/internamento",
  categoria: "medicamento" | "alimentacao" | "higiene" | "transporte" | "outros",
  prioridade: "baixa" | "normal" | "alta" | "urgente",
  descricao: "Texto do pedido",
  status: "pendente" | "lido" | "em_andamento" | "atendido" | "rejeitado",
  criadoEm: timestamp,
  medicoResponsavel: "UID do medico"
}
```

**Fluxo de Criacao:**
```javascript
criarPedidoPaciente(dadosPedido) → {
  // Valida se paciente esta internado
  verificarAcessoFuncionalidade(pacienteUid, "pedidos")
  
  // Busca dados do internamento atual
  getDadosInternamento(pacienteUid) → consultaAtiva
  
  // Adiciona dados contextuais
  pedidoCompleto = {
    ...dadosPedido,
    internamentoId: consultaAtiva.id,
    medicoResponsavel: consultaAtiva.medicoResponsavel,
    secaoAtual: consultaAtiva.secaoAtual,
    leitoAtual: consultaAtual.leitoAtual
  }
  
  // Salva no Firebase
  addDoc(collection(db, "pedidos"), pedidoCompleto)
}
```

### **GerirPedidosScreen.js - Interface Medica**

**Dashboard de Pedidos:**
```javascript
useEffect → {
  // Carrega pedidos do medico logado
  getPedidosDoMedico(medicoUid) → pedidos[]
  
  // Agrupa por status para contadores
  calcularEstatisticas(pedidos)
}

// FILTROS DINAMICOS
filtrarPedidos(status, busca) → {
  pedidos.filter(p => 
    (status === "todos" || p.status === status) &&
    (p.descricao.includes(busca) || p.pacienteNome.includes(busca))
  )
}

// ACOES DO MEDICO
marcarComoLido(pedidoId) → atualizarStatusPedido(pedidoId, "lido")
responderPedido(pedidoId, resposta) → 
  updateDoc(pedidoRef, { 
    resposta, 
    respondidoEm: new Date(),
    status: "atendido" 
  })
```

## Integracao com Sistema de Pacientes

### **PacienteService.js - Ponte entre Modulos**

```javascript
// BUSCA INTELIGENTE DE PACIENTES
buscarPacientesDisponiveis(termo) → {
  // Busca em ambas colecoes
  Promise.all([
    buscarEm_colecaoPacientes(termo),
    buscarEm_colecaoUsuarios(termo)
  ])
  
  // Filtra apenas nao internados
  pacientesEncontrados.filter(p => 
    !verificarSeEstaInternado(p.uid))
  
  return pacientesLivres
}

// VERIFICACAO DE INTERNAMENTO
verificarSeEstaInternado(pacienteUid) → {
  query(collection("consultas"),
    where("pacienteUid", "==", pacienteUid),
    where("status", "==", "internado"))
  
  return !consultasAtivas.empty
}
```

## Fluxo Completo de Internamento

### **Da Pre-entrada ao Internamento Ativo**

```javascript
// ETAPA 1: PRE-ENTRADA (PreEntradaScreen.js)
handleSubmitPreEntrada() → {
  // 1. Autocompletar ou dados manuais
  dadosCompletos = pacienteSelecionado || dadosFormulario
  
  // 2. Validacao minima (emergencia)
  if (!nomeCompleto || !servicoNecessario) → ERRO
  
  // 3. Criacao inteligente
  PreEntradaService.criarPreEntrada(dados) → {
    verificarPacienteExistente()
    criarUsuarioSeNecessario()
    salvarPreEntrada(status: "aguardando_validacao")
  }
}

// ETAPA 2: LISTAGEM (GerirEntradasComplexaScreen.js)  
carregarPreEntradas() → {
  // Busca apenas pre-entradas pendentes
  query(collection("preEntradas"),
    where("status", "==", "aguardando_validacao"),
    where("medicoResponsavel", "==", medicoUid))
}

// ETAPA 3: VALIDACAO (ValidarInternamentoScreen.js)
validarInternamento() → {
  // 1. Verificacao de leito
  LeitoService.verificarLeitoOcupado(secao, leito)
  if (ocupado) → BLOQUEIA validacao
  
  // 2. Criacao da consulta
  ConsultaService.criarConsulta({
    status: "internado",
    secaoAtual: secaoSelecionada,
    leitoAtual: leitoSelecionado,
    medicoResponsavel: medicoUid,
    dataInternamento: now()
  })
  
  // 3. Atualizacao da pre-entrada
  updateDoc(preEntradaRef, { 
    status: "validada",
    validadaEm: now()
  })
}

// ETAPA 4: GESTAO ATIVA (PacientesInternadosScreen.js)
listarPacientesInternados() → {
  // Busca consultas ativas do medico
  query(collection("consultas"),
    where("medicoResponsavel", "==", medicoUid),
    where("status", "==", "internado"))
  
  // Para cada consulta, busca dados do paciente
  consultasComPacientes = await Promise.all(
    consultas.map(async c => {
      pacienteData = await buscarDadosPaciente(c.pacienteUid)
      return { ...c, paciente: pacienteData }
    })
  )
}
```

## Componentes Reutilizaveis

### **AutoCompletePaciente.js**

```javascript
// ESTADO E LOGICA
const [sugestoes, setSugestoes] = useState([])
const [mostrarDropdown, setMostrarDropdown] = useState(false)

// BUSCA COM DEBOUNCE
const buscarSugestoes = useMemo(() => 
  debounce(async (termo) => {
    if (termo.length >= 2) {
      const result = await PacienteService.buscarPacientesDisponiveis(termo)
      setSugestoes(result.pacientes)
      setMostrarDropdown(true)
    }
  }, 300), []
)

// SELECAO DE PACIENTE
const selecionarPaciente = (paciente) => {
  onSelecionarPaciente(paciente) // Callback para tela pai
  setMostrarDropdown(false)
  // Auto-preenche formulario na tela pai
}
```

## Integracao entre Telas

### **Navegacao e Passagem de Dados**

```javascript
// NAVEGACAO COM PARAMETROS
navigation.navigate('ConversaMensagem', {
  pacienteUid: "ID_DO_PACIENTE",
  medicoUid: "ID_DO_MEDICO", 
  pacienteNome: "Nome do Paciente"
})

// RECEBIMENTO NA TELA DESTINO
const { pacienteUid, medicoUid, pacienteNome } = route.params
```

**Principais Fluxos de Navegacao:**
```
HomeScreen → MensagensMedico → ConversaMensagem
HomeScreen → PreEntrada → (AutoComplete) → GerirEntradas
GerirEntradas → ValidarInternamento → PacientesInternados
PacientesInternados → PerfilPaciente → ConversaMensagem
HomeScreen → GerirPedidos → (Responder Pedido)
```

## Tratamento de Erros e Indices Firebase

### **Estrategia para Evitar Erros de Indice**

```javascript
// PROBLEMA: Query requires an index
query(collection("mensagens"),
  where("pacienteUid", "==", uid),
  orderBy("data", "desc")) // ← Requer indice composto

// SOLUCAO: Ordenacao Client-side
query(collection("mensagens"),
  where("pacienteUid", "==", uid))
  .then(snapshot => {
    // Ordenacao no JavaScript
    mensagens.sort((a, b) => 
      new Date(b.data?.seconds || 0) - new Date(a.data?.seconds || 0))
  })
```

### **Fallbacks e Robustez**

```javascript
// BUSCA MULTI-COLECAO
const buscarPaciente = async (pacienteUid) => {
  // Tenta na colecao principal
  let pacienteDoc = await getDoc(doc(db, "pacientes", pacienteUid))
  
  if (!pacienteDoc.exists()) {
    // Fallback para colecao usuarios
    pacienteDoc = await getDoc(doc(db, "usuarios", pacienteUid))
  }
  
  // Fallback para busca por email
  if (!pacienteDoc.exists()) {
    const queryResult = await buscarPorEmail(email)
    return queryResult
  }
}
```

## Estados e Loading

### **Gestao de Estados de Carregamento**

```javascript
const [loading, setLoading] = useState(true)
const [mensagens, setMensagens] = useState([])
const [medicoAtual, setMedicoAtual] = useState(null)

// CARREGAMENTO PARALELO
useEffect(() => {
  const carregarDados = async () => {
    setLoading(true)
    try {
      const [mensagensResult, medicoResult] = await Promise.all([
        MensagemService.getMensagensDoMedico(medicoUid),
        AuthService.getCurrentMedico()
      ])
      
      setMensagens(mensagensResult.mensagens)
      setMedicoAtual(medicoResult.medico)
    } finally {
      setLoading(false)
    }
  }
}, [])
```

## Validacoes de Negocio

### **Regras de Internamento**
- Paciente so pode estar em 1 leito por vez
- Leito so pode ter 1 paciente por vez  
- Medico so pode internar em leitos disponiveis
- Pre-entrada pode ser feita sem todos os dados (emergencia)

### **Regras de Mensagem**
- Apenas medicos e pacientes internados podem conversar
- Mensagens organizadas por conversa (1:1)
- Historico completo preservado
- Identificacao clara do remetente

### **Regras de Pedidos**
- Apenas pacientes internados podem fazer pedidos
- Pedidos direcionados ao medico responsavel
- Controle de status completo
- Categorizacao para organizacao

## Performance e Otimizacao

### **Estrategias Implementadas**

```javascript
// 1. DEBOUNCE EM BUSCAS
const debouncedSearch = useMemo(() => 
  debounce(searchFunction, 300), [])

// 2. CARREGAMENTO PARALELO
const [result1, result2] = await Promise.all([
  service1.fetch(),
  service2.fetch()
])

// 3. ORDENACAO CLIENT-SIDE (evitar indices)
data.sort((a, b) => compareFunction(a, b))

// 4. CACHE DE DADOS DO MEDICO
// medicoAtual carregado uma vez e reutilizado

// 5. QUERIES OTIMIZADAS
// Minimo de where() clauses
// Evitar orderBy() quando possivel
```

Este sistema medico fornece todas as funcionalidades necessarias para gestao completa de internamentos, comunicacao com pacientes e controle de leitos, integrado de forma robusta com Firebase e com tratamento adequado de erros e casos extremos.


