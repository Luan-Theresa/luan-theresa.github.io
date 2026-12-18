# Planilha de convidados

As confirmações de presença do site caem sozinhas numa planilha do Google, organizada em três abas:

| Aba | Para que serve |
|---|---|
| **Resumo** | Totais que se atualizam sozinhos: confirmados, quem não vai, total de pessoas, quem ainda não respondeu. |
| **Convidados** | A lista de vocês. Escrevam **um nome por linha** na coluna "Convidado" (e, se quiserem, o lado: Noiva, Noivo ou Ambos). A situação (Confirmado, Não vai, Aguardando ou Verificar) aparece sozinha. A coluna "Código" é de uso interno: não precisa mexer nem mandar para ninguém. |
| **Respostas** | Uma linha por pessoa que respondeu ou foi confirmada por quem respondeu. |

## Como o convidado confirma

Todo mundo recebe o mesmo link do convite. Na parte "Confirme presença":

1. A pessoa digita pelo menos 3 letras do nome e toca no nome dela na lista que aparece.
2. Diz se vai ou não.
3. Se vai, procura quem da lista vai com ela (marido, esposa, filhos, amigos) e toca em cada nome.
4. Ao enviar, todos são confirmados de uma vez. Na aba Convidados aparece "Vai com ..." para quem respondeu e "Confirmado por ..." para quem foi junto.

- **Quem já respondeu some da busca**, tanto quem disse que vai quanto quem disse que não vai. Assim ninguém é confirmado duas vezes.
- **Nomes iguais**, como duas pessoas chamadas "Ana Souza", aparecem com uma dica ao lado ("Família da Theresa", "Criança"), tirada da coluna Observações. O que estiver entre parênteses não aparece.
- **Quem não acha o próprio nome** vê um link para falar com vocês no WhatsApp. Confiram a grafia na aba Convidados.
- **Para alguém responder de novo** (mudou de ideia, ou foi confirmado por engano): apaguem a linha da pessoa na aba Respostas. Ela volta a aparecer na busca.
- **Para corrigir a grafia de um nome**, editem o nome na aba Convidados. Não apaguem a linha de quem já respondeu.

Para ter uma cópia em Excel a qualquer momento: **Arquivo > Fazer download > Microsoft Excel (.xlsx)**.

## Instalar (uma vez só, uns 5 minutos)

1. Abra [sheets.new](https://sheets.new) com a conta Google que vai cuidar da lista e dê um nome à planilha, por exemplo "Convidados Luan & Theresa".
2. No menu, clique em **Extensões > Apps Script**.
3. Apague o que estiver no editor, cole **todo** o conteúdo do arquivo `planilha/Codigo.gs` e clique no disquete para salvar.
4. No topo do editor, escolha a função **configurar** e clique em **Executar**.
   - O Google pede permissão: **Revisar permissões**, escolha a conta e clique em **Permitir**.
   - Se aparecer "O Google não verificou este app", é normal (o app é de vocês): clique em **Avançado** e depois em **Acessar ... (não seguro)**.
5. Volte para a planilha: as abas Resumo, Convidados e Respostas já estão prontas.
6. No editor, clique em **Implantar > Nova implantação**. Na engrenagem, escolha **App da Web** e preencha:
   - Executar como: **Eu**
   - Quem pode acessar: **Qualquer pessoa**
7. Clique em **Implantar** e copie o **URL do app da Web** (termina em `/exec`).
8. Coloque esse endereço em `js/config.js`, no campo `confirmacao.planilha`, e publique o site.

Para testar, abra o endereço do passo 7 no navegador: deve aparecer "A planilha de convidados está funcionando."

## Bom saber

- **Respostas antigas, de nome escrito à mão:** a lista compara os nomes sem acentos e sem diferenciar maiúsculas. Quando um nome bate com mais de uma resposta, ou uma resposta bate com dois convidados de mesmo nome, a situação fica **Verificar** e a coluna Detalhe explica. Com a busca de nomes isso não acontece mais.
- **Respostas fora da lista:** a coluna "Está na lista?" da aba Respostas mostra **Não** para quem respondeu mas não foi encontrado na lista.
- A situação é recalculada a cada resposta e sempre que vocês mexem nos nomes. Se precisar, use o menu **Casamento > Atualizar a lista de convidados**.
- **Privacidade:** o endereço do passo 7 fica visível no código do site. Por ele dá para enviar respostas e procurar nomes: quem digita pelo menos 3 letras vê até 8 nomes de quem ainda não respondeu, e nada mais (nem lado, nem observações, nem quem já respondeu). Textos que pareçam fórmulas são gravados como texto comum.
- **Se mudar o código depois:** em **Implantar > Gerenciar implantações**, edite a implantação e escolha **Nova versão**. Assim o endereço continua o mesmo.
