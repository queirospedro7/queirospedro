# Pedro Queirós

## Execução local

No Windows, abre `stat.bat` para instalar as dependências em falta e iniciar o servidor de desenvolvimento. Fecha a janela para parar.

Para arrancar pelo terminal, usa Node.js 24 e instala as dependências com `npm ci`. O comando `npm run dev` inicia o site para desenvolvimento. Para testar a versão final, executa `npm run build` seguido de `npm start` e abre http://127.0.0.1:3000.

## Organização

| Pasta | Conteúdo |
| --- | --- |
| [src](src/) | Páginas HTML de início, contacto e erro 404 |
| [src/home](src/home/) | Página principal, apresentação, serviços, redes sociais e rodapé |
| [src/projects](src/projects/) | Entrada dos projetos, galerias, páginas de detalhe e protótipos |
| [src/content](src/content/) | Dados dos projetos e traduções |
| [src/scene](src/scene/) | Cena Three.js, letras, fita azul, partículas e logótipos das redes |
| [src/contact](src/contact/) | Formulário e animação do avião de papel |
| [src/shared](src/shared/) | Estilos globais, temas, idioma, scroll e código comum às páginas secundárias |
| [public](public/) | Imagens, ícone Q, textura, licença e script de tema |
| [server](server/) | Servidor de produção, validação e armazenamento dos contactos |
| [tests](tests/) | Testes da API e do site no navegador |

O Vite usa `src/` como raiz e recria `dist/` em cada compilação. Faz as alterações nos ficheiros de origem. O npm gere a pasta `node_modules/`.

## Editar o portefólio

- **Apresentação e redes** — Edita [src/index.html](src/index.html). As traduções inglesas estão em `data-en`. Substitui os links gerais do LinkedIn e do Instagram pelos teus perfis.
- **Projetos** — Edita [src/content/portfolio.js](src/content/portfolio.js) para alterar nomes, descrições, imagens e legendas. Mantém as versões em português e inglês na mesma ordem. Os protótipos estão em [story.js](src/projects/story.js).
- **Imagens** — Substitui os ficheiros temporários em [public/projetos](public/projetos/), dentro de `nexo/`, `pace/` ou `orbi/`. A capa é `01.webp` e as restantes imagens são `02.webp` e `03.webp`. Usa fotografias horizontais de proporção 3:2 com o assunto centrado.
- **Abertura** — A tipografia 3D está em [title.js](src/scene/title.js) e a fita azul em [ribbon.js](src/scene/ribbon.js). A abertura e o rodapé partilham os contornos DM Sans de [letters.json](src/scene/letters.json). Os símbolos das redes sociais vêm de Simple Icons 11.15.0 e as fontes constam de [networks.json](src/scene/networks.json).

## Desempenho 3D

A abertura em [opening.js](src/scene/opening.js) anima os contornos SVG enquanto [landscape.js](src/scene/landscape.js) prepara a cena. O scroll, o toque e o teclado permitem saltar a abertura. O botão Q repete a animação no topo. A preferência de movimento reduzido mantém a apresentação estática.

O Three.js gere a câmara, as geometrias e as transformações. [renderer.js](src/scene/renderer.js) desenha as malhas e partículas em WebGL2 com os shaders do portefólio. Esta implementação suporta atributos estáticos, matrizes, números e vetores de duas ou três componentes. Ao adicionar materiais ou texturas, verifica se o renderer os suporta. Os contornos de [letters.json](src/scene/letters.json) usam apenas os comandos SVG absolutos `M`, `L`, `Q` e `Z`.

A compilação gera versões Brotli dos ficheiros JavaScript e CSS. O servidor de produção escolhe entre os ficheiros comprimidos e os originais conforme o navegador. Mede os tamanhos transferidos com `npm run build` e `npm start`, pois o Vite em desenvolvimento serve os módulos originais.

## Testes

- `npm test` valida as regras de contacto numa pasta temporária.
- `npm run test:ui` compila e testa o percurso no Edge com Playwright. A variável `BROWSER_CHANNEL` permite selecionar outro canal instalado. Para guardar capturas, cria a pasta `test-results/` e define `VERIFY_CAPTURE=1`.

## Mensagens e publicação

O POST em `/api/contacto` recebe JSON com nome, email e mensagem. Quando escolhido, o assunto surge no início da mensagem entre parênteses retos. Cada submissão válida é guardada em texto simples em `~/.pedro-queiros/contactos.jsonl`, fora da pasta pública, na conta que executa o servidor. Não há envio automático por email. Restringe o acesso à pasta e define uma política de retenção antes de receber dados reais.

O servidor escuta em 127.0.0.1 e usa PORT ou 3000. Para publicar, usa o servidor Node com armazenamento persistente e HTTPS à frente do processo. Define PUBLIC_ORIGIN com a origem pública exata, incluindo o protocolo. Servir apenas dist não disponibiliza o formulário. O servidor de desenvolvimento é apenas para uso local.

O limite de cinco tentativas em dez minutos usa o endereço da ligação e a memória de cada processo. Reiniciar o processo repõe o contador. Atrás de proxy, o endereço pode ser partilhado pelos visitantes. Configura o limite por visitante no proxy de confiança e ajusta o limite da aplicação à topologia real antes de publicar. A aplicação ignora endereços encaminhados por omissão.
