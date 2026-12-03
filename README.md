<p align="center">
  <img src="docs/banner.png" alt="SafeShot" width="100%">
</p>

<p align="center"><a href="https://yanmfs.github.io/SafeShot/">Usar no navegador ou no celular</a> · <a href="../../releases/latest">Download</a> · <a href="README.en.md">English</a></p>

<p align="center"><img alt="licença MIT" src="https://img.shields.io/badge/licen%C3%A7a-MIT-d19a00?style=flat-square&labelColor=1b1f27"> <img alt="sistema Windows | macOS | Linux | Web" src="https://img.shields.io/badge/sistema-Windows%20%7C%20macOS%20%7C%20Linux%20%7C%20Web-d19a00?style=flat-square&labelColor=1b1f27"> <img alt="100% offline" src="https://img.shields.io/badge/100%25-offline-d19a00?style=flat-square&labelColor=1b1f27"> <img alt="feito com Tauri 2" src="https://img.shields.io/badge/feito%20com-Tauri%202-d19a00?style=flat-square&labelColor=1b1f27"></p>

Esconda CPF, telefone, e-mail, chave Pix e outros dados sensíveis em prints antes de enviar. Feito para dados brasileiros: CPF, CNPJ (inclusive o alfanumérico), RG, chave Pix, placa, CEP, DDD.

![SafeShot](docs/demo.gif)

| Claro                                                                | Escuro                                                               |
| -------------------------------------------------------------------- | -------------------------------------------------------------------- |
| ![Janela do SafeShot no tema claro](docs/shots/macos-light-main.png) | ![Janela do SafeShot no tema escuro](docs/shots/macos-dark-main.png) |

## Avisa na hora do print

Instalado no computador, o SafeShot fica na barra de menus (no Windows e no Linux, no ícone perto do relógio) e olha cada print novo: o que o sistema salva na Mesa ou na pasta de capturas e o que vai para a área de transferência. Se achar dados pessoais, aparece um aviso no canto da tela:

- **Cobrir e copiar:** cobre tudo o que achou, confere a imagem e deixa a versão coberta na área de transferência, pronta para colar no chat.
- **Revisar:** abre o print no SafeShot para você ajustar antes.

Print sem dado pessoal passa em silêncio. No Mac, o SafeShot reconhece os prints pela marca que o próprio sistema põe em cada captura, então outras imagens salvas na Mesa não geram aviso. O aviso mostra só o tipo de dado ("CPF, Pix e Telefone"), nunca o valor. Dá para desligar o aviso e a abertura junto com o computador nas configurações ou no ícone da barra.

|                                            Aviso, tema claro                                            |                                           Aviso, tema escuro                                            |
| :-----------------------------------------------------------------------------------------------------: | :-----------------------------------------------------------------------------------------------------: |
| <img src="docs/shots/alert-light.png" alt="Aviso do SafeShot no canto da tela, tema claro" width="384"> | <img src="docs/shots/alert-dark.png" alt="Aviso do SafeShot no canto da tela, tema escuro" width="384"> |

## No celular, sem instalar

O print quase sempre nasce no celular, então o SafeShot também roda no navegador: abra **<https://yanmfs.github.io/SafeShot/>**, escolha o print da galeria e toque em **Enviar** para mandar a imagem já coberta direto para o WhatsApp, o e-mail ou outro app. A leitura acontece no próprio aparelho, a página não consegue mandar nada para fora (a mesma política de segurança do app instalado) e, depois do primeiro uso, funciona sem internet.

- **Android (Chrome):** toque em "Instalar" no topo da página. Depois disso o SafeShot aparece no menu **Compartilhar** de qualquer app: compartilhe o print com ele e a leitura já começa.
- **iPhone (Safari):** Compartilhar → "Adicionar à Tela de Início". O iOS não deixa apps web aparecerem no menu Compartilhar, então abra o SafeShot e escolha o print da galeria.

No Android o caminho mais curto é tocar em **Compartilhar** na miniatura que aparece logo depois do print e escolher o SafeShot. O aviso automático existe só no computador: o iOS não deixa nenhum app olhar os prints em segundo plano, e no Android isso exige um app nativo, que está no roadmap.

|                                      Celular, tema claro                                       |                                      Celular, tema escuro                                      |
| :--------------------------------------------------------------------------------------------: | :--------------------------------------------------------------------------------------------: |
| <img src="docs/shots/mobile-light-main.png" alt="SafeShot no celular, tema claro" width="280"> | <img src="docs/shots/mobile-dark-main.png" alt="SafeShot no celular, tema escuro" width="280"> |

## Como funciona

<p align="center">
  <img src="docs/how-it-works.svg" alt="O SafeShot acha CPF, Pix e telefone, cobre cada dado do jeito que você escolher e mostra uma prévia igual ao arquivo salvo." width="100%">
</p>

## Destaques

- **Acha sozinho** CPF (até o meio escondido dos comprovantes), CNPJ, telefone, e-mail, Pix, cartão com CVV e validade, boleto, saldo, código de verificação por SMS, placa, RENAVAM, CEP, localização, IMEI, rastreio, carteira cripto, dados de saúde, QR Code, rostos e mais, lendo a imagem no seu aparelho.
- **Avisa na hora do print:** o app fica na barra de menus e, quando um print novo tem dados pessoais, oferece cobrir e copiar com um clique.
- **Três jeitos de esconder:** tarja sólida (a mais segura), tarja com rótulo ("CPF", "Telefone"…) ou um borrado suave que o app lê de novo e troca por tarja se algo ainda der para ler.
- **Prévia igual ao resultado**, e uma conferência de pixels no arquivo exportado antes de entregá-lo. O aviso depois de copiar ou salvar diz quantos itens foram cobertos, ou avisa quando nada foi.
- **Atalho global** para o fluxo "print → atalho → revisar → colar no chat", e fila para vários prints.
- **No computador e no celular:** app para Windows, macOS e Linux, e versão web que instala no celular e recebe prints pelo menu Compartilhar.
- **Nada sai do aparelho:** sem telemetria e sem rede.

## Por que existe

Antes de mandar um print eu abria um editor e riscava tudo na mão, e às vezes esquecia alguma coisa ou usava um desfoque que dá para reverter. O SafeShot acha os dados sozinho, inclusive os brasileiros que ferramentas estrangeiras não conhecem, e exporta uma cópia com tarjas sólidas e sem metadados.

## Instalar pelo Homebrew (macOS)

```sh
brew install --cask yanmfs/tap/safeshot
```

O Homebrew baixa o mesmo instalador da release e coloca o SafeShot em Aplicativos. É a versão universal, para Apple Silicon e Intel. Para atualizar, rode `brew update` e `brew upgrade --cask yanmfs/tap/safeshot`.

Se o macOS pedir confirmação na primeira abertura, veja a seção **Primeira abertura** abaixo. Mais detalhes em [instalação pelo Homebrew](docs/instalacao-homebrew.md).

## Download

Baixe o instalador na página de [Releases](../../releases):

- **macOS:** `SafeShot_x.y.z_universal.dmg`
- **Windows:** `SafeShot_x.y.z_x64-setup.exe`
- **Linux:** `SafeShot_x.y.z_amd64.AppImage` (qualquer distribuição) ou `SafeShot_x.y.z_amd64.deb` (Debian, Ubuntu e derivados)

## Primeira abertura

O app não é assinado com certificado pago, porque é um projeto pessoal e gratuito. Por isso o sistema mostra um aviso na primeira vez.

**macOS:** abra o `.dmg`, arraste o SafeShot para Aplicativos e abra. Se o sistema bloquear, vá em Ajustes do Sistema → Privacidade e Segurança e clique em "Abrir Mesmo Assim". Se aparecer a mensagem "está danificado", rode no Terminal:

```sh
xattr -cr /Applications/SafeShot.app
```

Na primeira vez que o aviso de prints liga, o macOS pode pedir permissão para o SafeShot ver a Mesa: é ali que os prints novos aparecem.

**Windows:** o instalador não pede administrador. Se o SmartScreen aparecer, clique em "Mais informações" e depois em "Executar assim mesmo".

**Linux:** dê permissão de execução ao `.AppImage` (`chmod +x SafeShot_*.AppImage`) e abra, ou instale o `.deb` com `sudo apt install ./SafeShot_*.deb`. No Linux a leitura usa sempre o Tesseract.

## Como usar

1. Arraste um ou mais prints para a janela, cole com `Ctrl/⌘+V` ou abra arquivos (PNG, JPG, WEBP, BMP, GIF; HEIC no macOS). Também dá para tirar o print para a área de transferência e apertar o atalho global (`Ctrl+Alt+Shift+S` no Windows, `⌃⌥⌘S` no macOS): o SafeShot abre com a imagem e já começa a leitura.
2. Espere a leitura do texto (alguns segundos). Os dados achados aparecem na imagem e na lista, já marcados para ocultar.
3. Revise: desmarque o que quiser manter, clique em qualquer palavra para ocultá-la, ou desenhe retângulos com `R`.
4. Escolha como ocultar na barra: **Tarja** (cor única, o padrão), **Rótulo** (tarja que diz "CPF", "Telefone"…) ou **Borrado** (borrão suave). A prévia na tela é exatamente o que será salvo.
5. Copie com `Ctrl/⌘+C` ou salve com `Ctrl/⌘+S`. O arquivo salvo se chama `<original>-safeshot.png` (ou `.jpg`, se você escolher JPEG nas configurações); o original nunca é alterado.
6. Confira a imagem antes de enviar. Segurar `Alt` (ou o botão do olho) mostra o original para comparar.
7. Com vários arquivos, o botão "Próxima" passa para a imagem seguinte da fila; cada uma é revisada e exportada separadamente.

No celular: arraste com um dedo para mover a imagem, use dois dedos para aproximar e toque numa palavra para cobri-la ou descobri-la. A lista de dados fica embaixo da imagem e **Enviar** abre o menu de compartilhamento do sistema.

## O que ele faz e o que não faz

Faz: lê o texto da imagem no seu computador (com o leitor do próprio sistema, Vision no macOS e o OCR do Windows, e com o Tesseract em português e inglês como alternativa), procura CPF, CNPJ, RG e outros documentos com número de contexto (CNH, título de eleitor, CTPS, RENAVAM, chassi), PIS, CNS, telefone com DDD válido, e-mail, CEP, endereço, chave Pix e Pix copia e cola, cartão (com verificação Luhn), CVV e validade, códigos de verificação de SMS e WhatsApp, senhas e frases de recuperação de carteira, agência, conta e IBAN, linha digitável de boleto e chave de NF-e (com os dígitos verificadores), saldo e salário, placa, data de nascimento, nome rotulado (inclusive o "Para" dos comprovantes de Pix), CID e dados de saúde rotulados, coordenadas de GPS, IMEI, MAC e número de série, código de rastreio dos Correios, carteiras de cripto, perfis @, IP, credenciais conhecidas e URLs com segredo, QR Codes, códigos de barras e rostos, além de uma lista sua de termos para sempre ocultar. A exportação usa tarja sólida (preta, branca ou cinza), apaga metadados e confere os pixels da imagem gerada antes de entregá-la.

Os detectores de texto ficam na biblioteca [pii-br](https://github.com/yanmfs/pii-br), que também serve para esconder dados pessoais em logs e em qualquer outro texto.

Não faz:

- Não garante achar tudo. O OCR erra em letra muito pequena, fundo com ruído ou fonte decorativa, e itens com confiança média aparecem como "Confira". A decisão final é sua.
- Não tem desfoque comum nem pixelização, de propósito: os dois espalham os pixels do texto e podem ser parcialmente revertidos. O "Borrado" é outra coisa: guarda só quatro tons por trecho, sem a forma das letras, e o app lê o resultado de novo e troca por tarja sólida o que ainda der para ler. Para um dado muito sensível, a tarja continua sendo a escolha mais segura.
- Cobre o QR Code inteiro, mas não diz o que ele contém: um QR pode guardar dados como cartão de embarque ou Pix, por isso o item vem marcado para ocultar.
- No JPEG as tarjas crescem até blocos de 16 pixels, para a compressão não deixar rastro do que está embaixo. Para texto, prefira PNG.
- Achar rostos em todo lugar: eles vêm do leitor do sistema, então funcionam no macOS e no Windows, mas não no Linux, na versão web nem com a opção "Sempre Tesseract". Assinaturas e outras informações que não são texto ficam por sua conta: use o retângulo.
- A versão web não tem o atalho global nem o leitor de texto do sistema: ela lê com o Tesseract, que é um pouco mais lento. Para o fluxo "print → atalho → colar", use o app instalado.

## Privacidade

Nada sai do computador: o OCR roda localmente (leitor do sistema ou Tesseract, com arquivos empacotados no app) e a política de segurança do webview bloqueia conexões externas. Nenhuma imagem é gravada em disco além da exportação que você pede, não há histórico e os logs não guardam texto reconhecido.

O aviso de prints também roda só no computador: o SafeShot lê o print novo na memória, não guarda cópia nem histórico, e o que vai para a área de transferência é a versão coberta que você pediu.

Na versão web vale o mesmo: a página e os arquivos do leitor vêm do GitHub Pages, e a política de segurança da página só permite conexões com o próprio site, então a imagem não tem como sair do aparelho. O navegador guarda a página e os arquivos do leitor para funcionar sem internet, nunca as imagens. A única exceção é um print recebido pelo menu Compartilhar do Android: ele espera no navegador até a página abrir e é apagado em seguida.

## Rodar localmente

Pré-requisitos: Node.js LTS, pnpm, Rust (stable) e, no macOS, as Xcode Command Line Tools.

```sh
pnpm install
pnpm tauri dev
pnpm test
```

Versão web: `pnpm build:web` e `pnpm preview:web`, depois abra <http://localhost:4173/SafeShot/>.

## Roadmap

- Achar assinaturas em fotos de documentos.
- Aviso de prints no Android, com um app nativo.
- Ler o print direto do menu Compartilhar também no app instalado.

## Contribuir

Issues e pull requests são bem-vindos.

## Licença

[MIT](LICENSE)
