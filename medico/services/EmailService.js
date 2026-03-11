// SERVIÇO DE EMAIL - INTEGRAÇÃO FUTURA COM PROVEDOR REAL
// Este arquivo mostra como integrar com serviços de email reais

// EXEMPLO DE CONFIGURAÇÃO PARA DIFERENTES PROVEDORES:

// 1. SENDGRID
const sendEmailSendGrid = async (para, assunto, conteudo) => {
  // Configuração SendGrid
  const apiKey = 'SUA_API_KEY_SENDGRID';
  
  const dados = {
    personalizations: [{
      to: [{ email: para }],
      subject: assunto
    }],
    from: { email: 'hospital@seudominio.com' },
    content: [{
      type: 'text/html',
      value: conteudo
    }]
  };

  try {
    const response = await fetch('https://api.sendgrid.com/v3/mail/send', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(dados)
    });
    
    return { success: response.ok };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// 2. MAILGUN
const sendEmailMailgun = async (para, assunto, conteudo) => {
  const apiKey = 'SUA_API_KEY_MAILGUN';
  const dominio = 'SEU_DOMINIO_MAILGUN';
  
  const formData = new FormData();
  formData.append('from', 'Hospital <hospital@seudominio.com>');
  formData.append('to', para);
  formData.append('subject', assunto);
  formData.append('html', conteudo);

  try {
    const response = await fetch(`https://api.mailgun.net/v3/${dominio}/messages`, {
      method: 'POST',
      headers: {
        'Authorization': `Basic ${btoa(`api:${apiKey}`)}`
      },
      body: formData
    });
    
    return { success: response.ok };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// 3. NODEMAILER (SE USAR BACKEND NODE.JS)
const sendEmailNodemailer = async (para, assunto, conteudo) => {
  // Esta função seria executada no backend
  const dados = {
    para: para,
    assunto: assunto,
    conteudo: conteudo
  };
  
  try {
    const response = await fetch('https://seu-backend.com/api/send-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(dados)
    });
    
    return { success: response.ok };
  } catch (error) {
    return { success: false, error: error.message };
  }
};

// TEMPLATE DE EMAIL PADRÃO
export const criarTemplateEmailCredenciais = (nomeCompleto, email, senha) => {
  return `
<!DOCTYPE html>
<html>
<head>
    <style>
        body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
        .container { max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background-color: #1A2253; color: white; padding: 20px; text-align: center; }
        .content { padding: 20px; background-color: #f9f9f9; }
        .credentials { background-color: #e8f4f8; padding: 15px; border-left: 4px solid #1A2253; margin: 20px 0; }
        .footer { text-align: center; padding: 20px; font-size: 12px; color: #666; }
        .button { display: inline-block; padding: 12px 24px; background-color: #1A2253; color: white; text-decoration: none; border-radius: 5px; margin: 10px 0; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1>🏥 Sistema Hospitalar</h1>
        </div>
        
        <div class="content">
            <h2>Olá, ${nomeCompleto}!</h2>
            
            <p>Sua pré-entrada no hospital foi registrada com sucesso. Agora você pode acessar o sistema com suas credenciais:</p>
            
            <div class="credentials">
                <h3>📧 Suas Credenciais de Acesso:</h3>
                <p><strong>Email:</strong> ${email}</p>
                <p><strong>Senha Temporária:</strong> ${senha}</p>
            </div>
            
            <h3>Como Acessar:</h3>
            <ol>
                <li>Acesse o sistema hospitalar</li>
                <li>Clique em "PACIENTE"</li>
                <li>Digite seu email e senha temporária</li>
                <li>Você será solicitado a criar uma nova senha no primeiro acesso</li>
            </ol>
            
            <p><strong>⚠️ Importante:</strong> Por segurança, você deve trocar sua senha no primeiro acesso.</p>
            
            <a href="#" class="button">Acessar Sistema</a>
        </div>
        
        <div class="footer">
            <p>Este email foi enviado automaticamente pelo Sistema Hospitalar.</p>
            <p>Se você não solicitou este acesso, entre em contato conosco.</p>
        </div>
    </div>
</body>
</html>
  `;
};

// FUNÇÃO PRINCIPAL DE ENVIO (ESCOLHER PROVEDOR)
export const enviarEmailCredenciais = async (para, nomeCompleto, senha) => {
  const assunto = 'Credenciais de Acesso - Sistema Hospitalar';
  const conteudo = criarTemplateEmailCredenciais(nomeCompleto, para, senha);
  
  // ESCOLHA UM PROVEDOR:
  // return await sendEmailSendGrid(para, assunto, conteudo);
  // return await sendEmailMailgun(para, assunto, conteudo);
  // return await sendEmailNodemailer(para, assunto, conteudo);
  
  // POR ENQUANTO, APENAS LOG NO CONSOLE
  console.log('📧 EMAIL SIMULADO ENVIADO:');
  console.log('Para:', para);
  console.log('Assunto:', assunto);
  console.log('Template criado com sucesso!');
  
  return { success: true };
};

// CONFIGURAÇÃO DE DESENVOLVIMENTO/PRODUÇÃO
export const configurarEmail = () => {
  const isProduction = false; // Mude para true em produção
  
  if (isProduction) {
    // Use provedor real
    return 'sendgrid'; // ou 'mailgun', 'nodemailer'
  } else {
    // Apenas logs no desenvolvimento
    return 'console';
  }
};
