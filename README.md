# 🐉 Brasafunda

Jogo idle de gestão, criação de dragão e defesa, feito em HTML/JavaScript puro e empacotado como app Android com Capacitor.

Você lidera um pequeno clã de anões refugiados. Contrate lenhadores, pescadores, mineiros, ferreiros e guardas, equilibre a **comida** (cada melhoria aumenta o apetite do clã) e proteja **Brasa**, a dragoa que nasce sob a vila, das hordas da Coroa de Cinzas.

- 10 capítulos com história completa (prólogo, diálogos, chefe final e epílogo)
- **Brasa evolui:** começa como um **ovo** achado na caverna, choca com o calor da forja, vira **filhote**, **jovem** e **adulta**, e só então sopra fogo contra as hordas
- **Caverna:** o calor atrai larvas, morcegos, aranhas e rainhas-larva. Toque nos bichos para esmagá-los, compre Tochas da Caverna, e deixe a Brasa lutar sozinha quando nascer
- Se uma horda vencer a defesa antes de Brasa ser adulta, os invasores saqueiam o armazém e soltam mais bichos na caverna
- Modo infinito depois do final
- Salvamento automático e ganho offline
- Funciona em celular (deitado ou em pé) e no navegador

## Jogar no navegador

```bash
npm install
npm start     # abre em http://localhost:8080
```

Ou apenas abra `www/index.html`.

## Gerar o APK pelo GitHub (sem instalar nada)

1. Crie um repositório no GitHub e envie estes arquivos (`git push`).
2. Abra a aba **Actions** do repositório. O workflow **Gerar APK Android** roda sozinho a cada push (ou clique em *Run workflow*).
3. Quando terminar (uns 5 minutos), abra a execução e baixe **Brasafunda-apk** em *Artifacts*.
4. Descompacte o zip, copie `Brasafunda.apk` para o celular e instale. O Android vai pedir para permitir "instalar apps de fontes desconhecidas".

Para publicar em **Releases** (link de download fixo), crie uma tag: `git tag v1.0 && git push --tags`.

## Gerar o APK no seu computador

Precisa de Node 20, JDK 17 e Android SDK.

```bash
npm install
npx cap add android
npx cap sync android
cd android && ./gradlew assembleDebug
# APK em android/app/build/outputs/apk/debug/app-debug.apk
```

## Estrutura

```
www/
  index.html, css/style.css
  js/story.js    história, diálogos e capítulos
  js/engine.js   economia, fome, hordas, chefe, save
  js/scene.js    desenho da vila em canvas
  js/ui.js       interface, áudio, entrada
capacitor.config.json
.github/workflows/build-apk.yml
```

## Ajustar o jogo

- Texto da história: `www/js/story.js`
- Custos, produção e dificuldade: `www/js/engine.js` (tabelas `WORKERS`, `UPGRADES` e constantes no topo; `enemyPower` controla a força das hordas)
- Nome/ID do app: `capacitor.config.json`

## Observações

O APK gerado é *debug*, bom para uso pessoal e testes. Para publicar na Google Play é preciso assinar um build *release* com sua própria chave e trocar o ícone padrão do Capacitor.
