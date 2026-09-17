# Sistema Hospitalar Completo

Sistema integrado de gestao hospitalar com tres modulos principais: **Medico**, **Paciente** e **Administrativo**.

## Visao Geral do Projeto

Este projeto implementa um sistema hospitalar completo desenvolvido em **React Native** com **Firebase** como backend. O sistema e organizado em tres modulos independentes mas integrados, cada um com suas proprias funcionalidades e niveis de acesso.

# Sistema Hospitalar Completo

Sistema integrado de gestão hospitalar com três módulos principais: **Médico**, **Paciente** e **Administrativo**.

## Visão Geral do Projeto

Este projeto implementa um sistema hospitalar completo desenvolvido em **React Native** com **Firebase** como backend. O sistema é organizado em três módulos independentes mas integrados, cada um com suas próprias funcionalidades e níveis de acesso.

## Tecnologias utilizadas

- Node.js
- Expo
- React Native
- _(adiciona aqui outras bibliotecas/frameworks relevantes, ex: base de dados, navegação, etc.)_

## Como inicializar o sistema

### Pré-requisitos

Ter o Node.js instalado (versão 18 ou superior — o Expo já não suporta versões mais antigas). Verifica com:
node -v

### Passos

1. **Instalar o Node.js** — Faz o download em [nodejs.org](https://nodejs.org) e instala a versão LTS.
2. **Abrir o projeto** — Abre a pasta do projeto no VS Code (ou no terminal, navega até à pasta com):
    cd caminho/para/hospital-app-prototype

3. **Instalar as dependências** — No terminal, dentro da pasta do projeto, corre:
   npm install
Isto vai instalar todos os pacotes de que o projeto depende (podem aparecer avisos amarelos "deprecated" — são normais e não impedem o funcionamento).

4. **Iniciar o servidor de desenvolvimento** — Corre:
   npx expo start
   Vai aparecer um menu no terminal com várias opções para correr o projeto.
   
5. **Escolher onde correr a aplicação** — No menu que aparece, escolhe uma das opções:
   - Pressiona `w` — abre no navegador (web)
   - Pressiona `a` — abre num emulador Android (precisa do Android Studio configurado)
   - Digitaliza o QR code com a app Expo Go no telemóvel — abre no telemóvel físico
5. **Projeto em execução** — Depois de escolhida a opção, a aplicação abre automaticamente e o projeto fica a correr. Para parar, volta ao terminal e pressiona `Ctrl + C`.

### Notas

- Se for a primeira vez a correr no telemóvel, é preciso instalar a app Expo Go (disponível na Play Store / App Store).
- Sempre que adicionares uma nova dependência ao projeto, corre `npm install` novamente antes de `npx expo start`.

### **Arquitetura Geral**
```
Sistema Hospitalar/
├── admin/                  # Modulo Administrativo
├── medico/                 # Modulo Medico  
├── pacientes/              # Modulo de Pacientes
├── App.js                  # Roteamento principal
├── firebase_config.js      # Configuracao Firebase
└── README_[MODULO].md      # Documentacao especifica
```

## Modulos do Sistema

### **1. Modulo Administrativo** (`/admin`)
**Responsabilidade:** Gestao completa do hospital e usuarios.

**Principais Funcionalidades:**
- Gestao hierarquica de administradores (superadmin + secundarios)
- Criacao e gerenciamento de medicos
- Gestao de pacientes e historico completo
- Configuracao da infraestrutura hospitalar (secoes e leitos)
- Dashboard com estatisticas e ocupacao
- Controle de permissoes por nivel de acesso

**Usuarios:**
- **Superadmin** (hardcoded): `admin@hospital.com` / `admin123`
- **Admins Secundarios**: Criados pelo superadmin

**Documentacao:** [README_ADMIN.md](admin/README_ADMIN.md)

### **2. Modulo Medico** (`/medico`)  
**Responsabilidade:** Gestao de pacientes e internamentos.

**Principais Funcionalidades:**
- Sistema de pre-entrada de pacientes (com busca inteligente)
- Validacao de internamentos com controle de leitos
- Comunicacao via mensagens com pacientes internados
- Gestao de pedidos/solicitacoes de pacientes
- Controle de ocupacao de leitos em tempo real
- Perfis completos de pacientes internados

**Usuarios:** Medicos criados pelo admin (recebem credenciais por email)

**Documentacao:** [README_MEDICO.md](README_MEDICO.md)

### **3. Modulo de Pacientes** (`/pacientes`)
**Responsabilidade:** Interface para pacientes internados.

**Principais Funcionalidades:**
- **Acesso Restrito**: Apenas pacientes internados tem acesso as funcionalidades
- Chat direto com medico responsavel
- Sistema de pedidos/solicitacoes 
- Visualizacao de relatorios medicos
- Historico clinico pessoal
- Auto-cadastro ou completar cadastro iniciado por medico

**Usuarios:** Pacientes (podem se cadastrar ou ser cadastrados por medicos)

**Documentacao:** [README_PACIENTE.md](README_PACIENTE.md)

## Fluxo de Integracao entre Modulos

### **Fluxo Completo: Da Admissao ao Internamento**

```
1. ADMIN cria MEDICO → 2. MEDICO cria PRE-ENTRADA → 3. MEDICO valida INTERNAMENTO → 4. PACIENTE acessa funcionalidades
```

**Detalhamento:**

```
ADMIN cria medico
    ↓
Medico recebe credenciais por email
    ↓
Medico faz login
    ↓
Medico cria pre-entrada de paciente
    ↓
Medico valida internamento
    ↓
Sistema verifica disponibilidade de leito
    ↓
Paciente e internado
    ↓
Paciente pode acessar chat/pedidos
    ↓
Medico gerencia pedidos e conversa
    ↓
Admin monitora todo o processo
```

### **Fluxo de Dados Compartilhados**

**Colecoes Firebase Principais:**
- `administradores` - Dados dos admins
- `medicos` - Dados dos medicos  
- `pacientes` + `usuarios` - Dados dos pacientes (multi-colecao)
- `consultas` - Internamentos ativos/historico
- `mensagens` - Chat medico-paciente
- `pedidos` - Solicitacoes de pacientes
- `hospitalConfig` - Configuracao geral
- `secoes` - Secoes hospitalares
- `leitos` - Leitos por secao

### **Sistema de Controle de Acesso**

**Por Modulo:**
```javascript
// ADMIN: Acesso baseado em nivel hierarquico
if (admin.nivel === "superadmin") {
  // Todas as funcionalidades
} else if (admin.nivel === "admin") {  
  // Todas exceto gerir administradores
}

// MEDICO: Acesso baseado em status ativo
if (medico.ativo === true) {
  // Acesso completo as funcionalidades medicas
}

// PACIENTE: Acesso baseado em internamento
if (paciente.status === "internado") {
  // Acesso a chat, pedidos, relatorios
} else {
  // Apenas historico clinico
}
```

## Tecnologias Utilizadas

### **Frontend**
- **React Native** - Framework principal
- **React Navigation** - Navegacao entre telas
- **Firebase SDK** - Integracao com backend
- **EmailJS** - Envio de emails (credenciais)

### **Backend**  
- **Firebase Auth** - Autenticacao de usuarios
- **Cloud Firestore** - Banco de dados NoSQL
- **Firebase Storage** - Armazenamento de arquivos

### **Ferramentas de Desenvolvimento**
- **Git** - Controle de versao
- **VS Code / Cursor** - IDE
- **Firebase Console** - Gerenciamento do backend

## Configuracao e Instalacao

### **1. Pre-requisitos**
```bash
# Node.js (versao 16 ou superior)
node --version

# React Native CLI
npm install -g react-native-cli

# Expo CLI (se usando Expo)
npm install -g @expo/cli
```

### **2. Instalacao**
```bash
# Clonar o repositorio
git clone [URL_DO_REPOSITORIO]
cd hospital-system

# Instalar dependencias
npm install

# Configurar Firebase
# 1. Criar projeto no Firebase Console
# 2. Configurar Authentication (email/senha)
# 3. Criar banco Firestore
# 4. Atualizar firebase_config.js com suas credenciais
```

### **3. Configuracao do Firebase**

**firebase_config.js:**
```javascript
export const firebaseConfig = {
  apiKey: "sua-api-key",
  authDomain: "seu-projeto.firebaseapp.com", 
  projectId: "seu-projeto-id",
  storageBucket: "seu-projeto.appspot.com",
  messagingSenderId: "123456789",
  appId: "sua-app-id"
}
```

**Firestore Rules (basicas):**
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Permitir leitura/escrita para usuarios autenticados
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### **4. Executar o Projeto**
```bash
# Para Web
npm start

# Para iOS
npx react-native run-ios

# Para Android  
npx react-native run-android
```

## Principais Recursos Implementados

### **Sistema de Mensagens**
- Chat em tempo real medico-paciente
- Historico completo de conversas
- Identificacao clara de remetente/destinatario
- Busca de conversas por paciente

### **Controle de Leitos**
- Verificacao em tempo real de ocupacao
- 8 secoes × 20 leitos = 160 leitos totais
- Prevencao de ocupacao dupla
- Dashboard de estatisticas

### **Sistema de Pedidos**
- Pacientes fazem solicitacoes categorizadas
- Medicos gerenciam e respondem pedidos  
- Controle de status (pendente → atendido)
- Priorizacao de pedidos

### **Autenticacao Robusta**
- Multi-estrategia de busca de usuarios
- Auto-correcao de dados inconsistentes
- Logout seguro
- Verificacao de permissoes

### **Interface Responsiva**
- Adaptacao web/mobile
- Feedback visual discreto
- Navegacao intuitiva
- Estados de loading e erro

## Casos de Uso Principais

### **Caso 1: Internamento de Emergencia**
1. Medico acessa "Pre-entrada"
2. Preenche apenas dados essenciais (nome + servico)
3. Valida internamento em leito disponivel
4. Paciente e internado e pode acessar funcionalidades

### **Caso 2: Comunicacao Medico-Paciente**
1. Paciente envia mensagem via "Mensagem Direta"
2. Medico recebe notificacao em "Mensagens"
3. Medico responde atraves da conversa
4. Historico e preservado

### **Caso 3: Solicitacao de Paciente**
1. Paciente cria pedido em "Pedidos" (ex: medicamento)
2. Pedido aparece em "Gerir Pedidos" do medico responsavel
3. Medico marca como "em andamento" e responde
4. Paciente ve status atualizado

### **Caso 4: Gestao Administrativa**
1. Admin cria novo medico em "Gerir Medicos"
2. Medico recebe credenciais por email
3. Admin configura novas secoes em "Gerir Hospital"  
4. Admin monitora ocupacao em "Estatisticas"

## Seguranca e Validacoes

### **Validacoes Implementadas**
- Verificacao de email unico em todo o sistema
- Controle de acesso baseado em status (internado/ativo)
- Validacao de leitos disponiveis antes de internamento
- Permissoes hierarquicas (superadmin > admin > usuarios)

### **Tratamento de Erros**
- Fallbacks para dados inconsistentes
- Auto-correcao automatica quando possivel
- Mensagens de erro especificas e claras
- Logs estruturados para debugging

### **Performance**
- Carregamento paralelo de dados
- Cache de informacoes frequentes
- Debounce em buscas
- Queries otimizadas (sem indices desnecessarios)

## Estrutura de Branches

### **Branches Principais**
- `main` - Codigo de producao estavel
- `admin` - Desenvolvimento do modulo admin
- `medico` - Desenvolvimento do modulo medico  
- `paciente-correcao` - Correcoes e melhorias dos pacientes

### **Workflow de Desenvolvimento**
```bash
# Trabalho em branch especifica
git checkout paciente-correcao

# Fazer mudancas e commits
git add .
git commit -m "Implementa nova funcionalidade"

# Merge para main quando estavel
git checkout main
git merge paciente-correcao
```

## Proximos Desenvolvimentos

### **Funcionalidades Pendentes**
- Sistema de backup automatico
- Relatorios medicos em PDF
- Notificacoes push
- Sistema de agendamento
- Integracao com equipamentos medicos

### **Melhorias Tecnicas**
- Testes automatizados
- CI/CD pipeline
- Monitoramento de performance
- Otimizacao de queries Firebase
- Implementacao de cache Redis

## Suporte e Manutencao

### **Logs e Debugging**
- Logs estruturados em todas as operacoes
- Console do Firebase para monitoramento
- Tratamento especifico de erros comuns

### **Backup e Recuperacao**
- Backup automatico do Firestore
- Procedimentos de recuperacao documentados
- Versionamento de dados criticos

### **Monitoramento**
- Metricas de uso por modulo
- Performance de queries
- Alertas para erros criticos

---

## Contato e Colaboracao

Este projeto foi desenvolvido como sistema hospitalar integrado para demonstracao de competencias em desenvolvimento full-stack com React Native e Firebase.

**Estrutura da Documentacao:**
- [README_ADMIN.md](admin/README_ADMIN.md) - Documentacao tecnica detalhada do modulo administrativo
- [README_MEDICO.md](README_MEDICO.md) - Documentacao tecnica detalhada do modulo medico  
- [README_PACIENTE.md](README_PACIENTE.md) - Documentacao tecnica detalhada do modulo de pacientes

**Desenvolvido para:** Demonstracao academica e profissional
**Versao:** 1.0  
**Status:** Funcional e demonstravel


