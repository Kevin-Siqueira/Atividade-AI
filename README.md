# IssoProcura

Uma interface web de conversa que usa o GitHub Models. A chave de acesso fica no servidor Node.js e não é enviada ao navegador.

## Requisitos

- Node.js 18 ou superior
- Uma conta com acesso ao GitHub Models
- Um token do GitHub autorizado a usar o GitHub Models

## Configuração

1. Clone ou baixe este repositório e abra a pasta do projeto no terminal.
2. Crie o arquivo local `.env` a partir do exemplo:

   ```powershell
   Copy-Item .env.example .env
   ```

3. Abra `.env` e substitua `github_pat_SEU_TOKEN` pelo seu token:

   ```text
   GITHUB_MODELS_TOKEN=SEU_TOKEN
   GITHUB_MODELS_MODEL=gpt-4o
   GITHUB_MODELS_ENDPOINT=https://models.inference.ai.azure.com/chat/completions
   PORT=3000
   ```

   O token é uma credencial privada: não o coloque no `index.html`, não o compartilhe e não envie o arquivo `.env` para o GitHub. O `.gitignore` exclui esse arquivo do Git.

## Executar

Na pasta do projeto:

```powershell
npm start
```

Abra [http://localhost:3000](http://localhost:3000) no navegador. Mantenha o terminal e o servidor abertos enquanto usar a aplicação. Para parar o servidor, pressione `Ctrl+C` nesse terminal.

O projeto não precisa instalar pacotes com npm: usa módulos nativos do Node.js.

## Configurações opcionais

Os valores de `.env` podem ser alterados:

- `GITHUB_MODELS_TOKEN`: token usado pelo servidor para autenticar as chamadas ao GitHub Models.
- `GITHUB_MODELS_MODEL`: modelo solicitado; o padrão é `gpt-4o`.
- `GITHUB_MODELS_ENDPOINT`: endpoint compatível com a API de chat; o padrão está indicado no exemplo.
- `PORT`: porta local; o padrão é `3000`.

Depois de editar `.env`, pare e inicie o servidor novamente para carregar as alterações. Se a porta 3000 já estiver ocupada, defina `PORT=3001` em `.env`, reinicie e abra `http://localhost:3001`.

## Verificar a configuração

Com o servidor ativo, abra [http://localhost:3000/api/status](http://localhost:3000/api/status). A resposta informa se o token foi carregado e qual modelo está configurado; ela não revela o token.

## Solução de problemas

- **“Token não configurado”**: confira se o arquivo se chama `.env` (não `.env.example` ou `env`) e se `GITHUB_MODELS_TOKEN` tem um valor. Reinicie o servidor.
- **`EADDRINUSE`**: outra aplicação já está usando a porta. Pare a instância anterior ou escolha outra porta com `PORT`.
- **Erro de rede/DNS**: confira a conexão, VPN, proxy, firewall e se o computador consegue resolver o domínio configurado em `GITHUB_MODELS_ENDPOINT`.
- **Erro 401 ou 403**: confirme se o token é válido e se a conta tem acesso ao GitHub Models.
- **Erro 429**: confira os limites de uso e tente novamente mais tarde.

## Segurança e publicação

O backend mantém a chave fora do navegador, mas este projeto ainda não implementa autenticação de usuários nem limitação de requisições. Use-o localmente ou, antes de disponibilizá-lo publicamente, adicione autenticação, proteção contra abuso e limites de uso. Em hospedagem, configure o token como variável de ambiente secreta no provedor; não publique `.env`.
