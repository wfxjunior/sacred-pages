# Reorganização da área pessoal

## Objetivo

Deixar a área logada com aparência e uso de app: uma ação principal por tela, menos repetição, navegação previsível e blocos com espaço para respirar. Preservar identidade visual, rotas, dados reais e funcionalidades existentes.

## O que a revisão confirmou

- `/my-journey` reúne hoje saudação, Natal, jornada do dia, sequência, semana, jogos, continuar, recomendações e marcos; são muitos blocos competindo na mesma página.
- `/progress` já mostra números, calendário e marcos, mas o perfil repete sequência, jornadas concluídas e conquistas.
- `/profile` também concentra melhores tempos, conquistas atingidas e futuras, companheiros, acesso compartilhado e assinatura, formando uma página longa e sem uma função dominante.
- `/settings` já reúne conta, aparência, idioma, preferências, notificações, privacidade, assinatura, acessibilidade e dados; não precisa ser duplicada no perfil.
- No desktop, os dez destinos aparecem em uma lista única. No celular, a barra inferior tem cinco destinos e o topo acumula idioma, tema, notificações, progresso e perfil.

## Organização proposta

### 1. Minha jornada: a inicial pessoal

Ordem da página:

1. Saudação compacta, com menos altura.
2. Um único cartão principal:
   - se houver uma coleção em andamento, mostrar “Continuar de onde parou”, a próxima jornada real, o progresso da coleção e o botão Continuar;
   - se não houver progresso, mostrar a Jornada de hoje com seu botão principal;
   - quando Continuar for a ação principal, a Jornada de hoje fica disponível como ação secundária discreta, sem um segundo cartão grande.
3. Cartão da série de Natal somente durante a temporada, abaixo da ação principal para não disputar o primeiro olhar.
4. Um resumo compacto de ritmo, reunindo sequência atual e os últimos sete dias em um único bloco, com link para Meu progresso.
5. Recomendações no fim, limitadas a três coleções e sem competir com a ação principal.

Retirar dessa inicial apenas o cartão promocional de Jogos e a lista de marcos. Jogos continua na navegação; marcos fica em Meu progresso. Manter o puxar para atualizar e todos os estados de carregamento e vazio.

### 2. Meu progresso: todo o acompanhamento em um só lugar

Organizar o conteúdo real em três visões:

- **Visão geral:** sequência atual e maior sequência, jornadas concluídas, coleções iniciadas, tempo total e calendário de consistência.
- **Tempos:** melhores tempos, quantidade de conclusões e último tempo por jornada, usando os dados já existentes.
- **Conquistas:** marcos atingidos e próximos marcos, hoje divididos entre perfil e progresso.

As três visões ficam em abas compactas, inclusive no celular, para evitar uma página excessivamente longa. A aba escolhida fica na URL, permitindo voltar, recarregar e compartilhar o mesmo estado. Não criar números nem conquistas de exemplo.

### 3. Perfil: identidade, compartilhamento e conta

- Manter no topo foto, nome, data de entrada e ação de compartilhar a jornada.
- Substituir os seis cartões de estatísticas por um pequeno resumo do plano e um link para a área correspondente de Configurações.
- Mover estatísticas, melhores tempos e conquistas para Meu progresso.
- Remover a prévia duplicada de companheiros; a lista completa continua em Juntos.
- Manter “Quem pode acompanhar minha jornada” como uma seção de privacidade e compartilhamento, com acesso a Juntos.
- Manter Configurações e Sair como ações de conta, com hierarquia visual secundária.

### 4. Navegação mais clara

**Desktop**

Agrupar os destinos existentes, sem criar uma segunda navegação:

```text
MINHA ÁREA
  Minha jornada
  Hoje
  Devocional

MINHA CAMINHADA
  Meu progresso
  Diário
  Favoritos

EXPLORAR
  Biblioteca
  Jogos
  Juntos

CONTA
  Perfil
  Configurações · idioma · tema
```

Os títulos dos grupos desaparecem quando a barra lateral está recolhida; os ícones, nomes acessíveis e dicas continuam disponíveis. A navegação ganha rolagem própria em telas baixas.

**Celular**

- Manter a barra inferior exatamente com Jornada, Hoje, Devocional, Jogos e Biblioteca.
- Manter o Progresso como ícone de bússola no topo e as notificações acessíveis.
- Trocar o acesso direto do avatar por um painel de conta com Perfil, Diário, Favoritos, Juntos e Configurações.
- Colocar idioma e tema no início desse painel, com controles imediatos; não será necessário abrir Configurações para trocar.
- Reduzir o topo a logo, notificações, progresso e avatar, eliminando a fileira excessiva de pequenos controles.

### 5. Hierarquia visual

- Usar uma largura e um espaçamento consistentes entre Minha jornada, Progresso e Perfil.
- Reduzir cartões dentro de cartões e separar seções principalmente por títulos e espaço, não por novas molduras.
- Manter apenas um botão principal por bloco; ações secundárias usam contorno ou texto.
- Preservar botões confortáveis no celular, estados vazios, carregamento, contraste no tema escuro e conteúdo traduzido em EN/PT/ES.
- Não alterar paleta, tipografia, logo, texturas, jogos ou a aparência do caça-palavras.

## Detalhes técnicos

- Reorganizar principalmente `src/routes/my-journey.tsx`, `src/routes/progress.tsx`, `src/routes/profile.tsx` e `src/components/site/AppShell.tsx`.
- Reutilizar `useContinue`, `ContinueSection`, `RecentMilestones`, `useConsistency`, `useProgressStats`, `useBestTimes`, `useMilestones` e `AccessCircle`; mover apresentação, não reescrever consultas ou regras de dados.
- Criar um painel de conta reutilizável para o avatar no celular, usando os componentes de menu/painel já existentes.
- Adicionar as novas etiquetas aos dicionários EN/PT/ES; textos da área logada continuam usando chaves de `t()`.
- Extrair a escolha entre Continuar e Jornada de hoje para uma função pequena e testável, sem alterar a regra de qual jornada deve ser retomada.
- Manter todas as rotas atuais e seus links. Nenhuma mudança de banco, autenticação, pagamentos, IA ou servidor é necessária.

## Verificação

- Testar a escolha da ação principal: sem progresso abre a Jornada de hoje; com progresso abre a próxima jornada real da coleção mais recente.
- Conferir no navegador, com conta logada, os estados sem progresso e com progresso.
- Verificar em 390 × 606 e 1280 × 1800, nos temas claro e escuro e em PT, EN e ES.
- Confirmar que todos os destinos continuam alcançáveis, que o painel do avatar abre e fecha corretamente e que idioma e tema persistem após recarregar.
- Confirmar ausência de rolagem horizontal, textos cortados, sobreposição com a barra inferior e perda dos botões em telas baixas.
- Rodar os testes existentes, os novos testes da regra da inicial e a verificação final do projeto.

## Fora deste trabalho

Não inclui transformar os conteúdos de demonstração de Notificações e Favoritos em dados reais, nem alterar as funções de Juntos. Esses pontos permanecem separados da reorganização visual e da navegação.
