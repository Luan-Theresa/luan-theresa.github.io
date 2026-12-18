# Planilha de convidados

As confirmações de presença do site caem sozinhas numa planilha do Google, organizada em três abas:

| Aba | Para que serve |
|---|---|
| **Resumo** | Totais que se atualizam sozinhos: confirmados, quem não vai, total de pessoas, quem ainda não respondeu. |
| **Convidados** | A lista de vocês. Escrevam **um nome por linha** na coluna "Convidado" (e, se quiserem, o lado: Noiva, Noivo ou Ambos). A situação (Confirmado, Não vai, Aguardando ou Verificar) aparece sozinha. |
| **Respostas** | Tudo o que chegou pelo site. Se a mesma pessoa responder de novo, a linha dela é atualizada (não duplica). |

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

- **Nomes parecidos:** a lista compara os nomes sem acentos e sem diferenciar maiúsculas. "Ana Souza" na lista reconhece "Ana Paula Souza" no site. Quando um nome bate com mais de uma resposta, a situação fica **Verificar** e a coluna Detalhe mostra quais são.
- **Acompanhantes:** se o acompanhante também estiver na lista, ele aparece como Confirmado ("Vai como acompanhante de ...").
- **Respostas fora da lista:** a coluna "Está na lista?" da aba Respostas mostra **Não** para quem respondeu mas não foi encontrado na lista (geralmente nome escrito de outro jeito).
- A situação é recalculada a cada resposta e sempre que vocês mexem nos nomes. Se precisar, use o menu **Casamento > Atualizar a lista de convidados**.
- **Segurança:** o endereço do passo 7 fica visível no código do site. Ele só serve para *enviar* respostas: ninguém consegue ler a planilha por ele. Textos que pareçam fórmulas são gravados como texto comum.
- **Se mudar o código depois:** em **Implantar > Gerenciar implantações**, edite a implantação e escolha **Nova versão**. Assim o endereço continua o mesmo.
