/* Brasafunda — história completa (pt-BR)
   Cada capítulo tem: introdução, metas, desbloqueios e conclusão. */
(function (root) {
  'use strict';

  const speakers = {
    narrador: { name: 'Narrador',                 icon: '📜', color: '#d9c7a0' },
    berta:    { name: 'Mestra Berta Pedrafria',   icon: '👵', color: '#e8a33d' },
    ulfo:     { name: 'Ulfo Machadofundo',        icon: '🧔', color: '#8fd16a' },
    gisa:     { name: 'Gisa Remoinho',            icon: '👩', color: '#6ec6f2' },
    tonho:    { name: 'Tonho Ferrabrás',          icon: '👷', color: '#c9a27a' },
    tobias:   { name: 'Tobias Língua-de-Prata',   icon: '🎩', color: '#b79cf2' },
    brasa:    { name: 'Brasa',                    icon: '🐉', color: '#ff6b2c' },
    valdrek:  { name: 'Lorde Valdrek',            icon: '🦹', color: '#b04bd6' },
    voce:     { name: 'Você',                     icon: '⚒️', color: '#ffffff' }
  };

  const prologue = [
    { who: 'narrador', text: 'Há três invernos, a montanha de Pedrafria desabou em chamas. Ninguém soube dizer se foi trovão, traição ou apenas o cansaço da pedra velha.' },
    { who: 'narrador', text: 'Quarenta almas fugiram vivas. Hoje restam três, seguindo a mestra Berta por um vale que nenhum mapa conhece.' },
    { who: 'berta', text: 'Chega. Estes pés não andam mais. Tem água, tem mata e tem chão firme. Aqui a gente finca a bandeira.' },
    { who: 'ulfo', text: 'Mestra… o chão está quente. Sinta. Como se alguém respirasse embaixo da grama.' },
    { who: 'berta', text: 'Está, Ulfo. E ninguém vai comentar isso até termos um teto. Você, mestre de obras, é quem decide quem faz o quê por aqui. Eu cuido de manter todo mundo vivo.' },
    { who: 'gisa', text: 'Então vamos ao trabalho. Anão parado vira estátua.' }
  ];

  const chapters = [
    {
      id: 1, title: 'A Fumaça da Primeira Chaminé',
      intro: [
        { who: 'ulfo', text: 'Primeira regra de Pedrafria: sem madeira, sem teto. Contrate lenhadores. Depois que o machado acerta o primeiro tronco, eles trabalham sozinhos.' },
        { who: 'berta', text: 'Enquanto não há ninguém, toque em "Cortar lenha" e ajude com as próprias mãos. Mas o segredo de um bom líder é organizar, não suar.' },
        { who: 'voce', text: '(Dica: contrate Lenhadores na aba Clã e junte madeira. Cada dwarf novo também come, então fique de olho no peixe.)' }
      ],
      goals: [{ k: 'worker', id: 'lumber', v: 2 }, { k: 'res', id: 'wood', v: 60 }],
      unlocks: [],
      outro: [
        { who: 'narrador', text: 'A primeira chaminé solta fumaça no céu cinzento. Lá longe, viajantes cansados erguem a cabeça e mudam de rumo.' },
        { who: 'gisa', text: 'Andarilhos! Dá pra ver daqui. Vão querer trabalho… e comida.' }
      ]
    },
    {
      id: 2, title: 'O Primeiro Inverno',
      intro: [
        { who: 'gisa', text: 'Anão com barriga vazia é anão sem machado. O lago está cheio de peixe, só falta quem pesque.' },
        { who: 'berta', text: 'Guarde isto: toda boca nova come. E toda melhoria que acelera o trabalho acelera também o apetite. Se o peixe acabar, o trabalho cai pela metade e, com o tempo, o povo vai embora.' },
        { who: 'voce', text: '(Dica: Pescadores produzem comida. Mantenha sempre uma reserva de peixe e cuide do Armazém para guardar mais.)' }
      ],
      goals: [{ k: 'worker', id: 'fisher', v: 3 }, { k: 'res', id: 'fish', v: 100 }],
      unlocks: ['gatherer', 'nets', 'storage'],
      outro: [
        { who: 'narrador', text: 'A neve cai mansa. Dentro da vila, o cheiro de peixe assado aquece até as paredes.' },
        { who: 'ulfo', text: 'Nunca vi um inverno tão curto. A neve derrete antes de chegar ao chão… esse vale é esquisito.' }
      ]
    },
    {
      id: 3, title: 'O Murmúrio da Pedra',
      intro: [
        { who: 'tonho', text: 'Cheguei hoje e já quero furar essa serra. Mestra, a pedra daqui canta. É um tum… tum… tum… bem devagar.' },
        { who: 'berta', text: 'Pedra não canta, Tonho.' },
        { who: 'tonho', text: 'Essa canta. Dê-me picaretas e eu mostro.' },
        { who: 'voce', text: '(Dica: Mineiros trazem pedra. Pedra vai virar muralhas, torres e ferramentas melhores.)' }
      ],
      goals: [{ k: 'worker', id: 'miner', v: 2 }, { k: 'res', id: 'stone', v: 80 }],
      unlocks: ['miner', 'kitchen', 'picks'],
      outro: [
        { who: 'narrador', text: 'A picareta de Tonho atravessa a rocha e o chão desaba num salão escondido, banhado em luz cor de brasa.' },
        { who: 'tonho', text: 'Mestra… isso não é uma caverna. Isso são escamas.' },
        { who: 'brasa', text: '…quem… respira… acima de mim…?' },
        { who: 'berta', text: 'Todo mundo calado. Devagar. É um dragão. Dorme faz tempo, e é o calor dele que faz este vale florescer.' },
        { who: 'berta', text: 'Se alguém descobre o que está embaixo da nossa vila, virão para tomá-lo. Protejam o sono dele como se fosse o nosso.' }
      ]
    },
    {
      id: 4, title: 'Fumaça no Horizonte',
      intro: [
        { who: 'gisa', text: 'Vi tochas na serra ao amanhecer. Muitas. Bandeira cinza, com uma coroa de brasa apagada.' },
        { who: 'narrador', text: 'Um pergaminho preso a uma flecha cai no meio da praça.' },
        { who: 'valdrek', text: '"Pequenos anões: um dragão adormecido pertence a quem tiver coragem de acordá-lo e correntes para prendê-lo. Entreguem a fera ou conhecerão a Coroa de Cinzas. — Lorde Valdrek."' },
        { who: 'berta', text: 'Responderemos com muralha e escudo. Chame guardas e erga a Muralha. Hordas virão em intervalos; quando o cronômetro zerar, a defesa tem que estar à altura.' },
        { who: 'voce', text: '(Dica: Defesa = guardas + muralha + torres. Se a defesa for menor que a força inimiga, o dragão leva dano e você perde guardas.)' }
      ],
      goals: [{ k: 'worker', id: 'guard', v: 4 }, { k: 'upg', id: 'wall', v: 1 }, { k: 'waves', v: 1 }],
      unlocks: ['guard', 'wall'],
      waves: true,
      outro: [
        { who: 'narrador', text: 'Os batedores recuam deixando escudos quebrados pela grama. O vale cheira a ferro queimado.' },
        { who: 'ulfo', text: 'Eles voltam. Com mais gente. Com mais aço. E nós ainda lutamos com enxada e coragem.' },
        { who: 'berta', text: 'Então está na hora de lembrar quem somos. Somos de Pedrafria. Somos ferreiros.' }
      ]
    },
    {
      id: 5, title: 'A Forja de Pedrafria',
      intro: [
        { who: 'ulfo', text: 'Escudo de madeira é lenha cara. Preciso de ferro, e ferro pede forja.' },
        { who: 'berta', text: 'Os ferreiros usam pedra e madeira para fazer ferro. Se faltar um dos dois, a forja esfria. Cuide dos estoques.' },
        { who: 'voce', text: '(Dica: Ferreiros convertem pedra e madeira em ferro. Ferro compra armaduras e torres.)' }
      ],
      goals: [{ k: 'worker', id: 'smith', v: 2 }, { k: 'res', id: 'iron', v: 50 }],
      unlocks: ['smith', 'bellows', 'armor'],
      outro: [
        { who: 'narrador', text: 'O primeiro lingote nasce rubro sobre a bigorna. Lá embaixo, a caverna estremece de leve.' },
        { who: 'brasa', text: '…calor… bom…  esse… cheiro… é lar…' },
        { who: 'tonho', text: 'Ela gostou da forja. Mestra, o dragão gostou da nossa forja!' }
      ]
    },
    {
      id: 6, title: 'A Muralha que Respira',
      intro: [
        { who: 'berta', text: 'Uma muralha sozinha cai. Uma muralha com guardas, torres e teimosia faz o inimigo quebrar os dentes.' },
        { who: 'gisa', text: 'E tem mais: os mineiros acharam uma câmara quente sob o ninho. Dá para aquecê-la e dar mais espaço ao dragão.' },
        { who: 'voce', text: '(Dica: Torres de Besta somam defesa. O Ninho Aquecido aumenta a vida máxima de Brasa.)' }
      ],
      goals: [{ k: 'upg', id: 'wall', v: 4 }, { k: 'worker', id: 'guard', v: 7 }, { k: 'waves', v: 2 }],
      unlocks: ['tower', 'lair'],
      outro: [
        { who: 'narrador', text: 'Os inimigos recuam pela segunda vez. Na muralha, as pedras ainda estão quentes, como se respirassem.' },
        { who: 'ulfo', text: 'A muralha está viva, mestra. Eu juro. Ela esquenta quando a gente está com medo.' }
      ]
    },
    {
      id: 7, title: 'O Mercador de Línguas Finas',
      intro: [
        { who: 'narrador', text: 'Numa manhã de névoa, um mercador de cartola chega à vila trazendo sal, tecidos e muita simpatia.' },
        { who: 'tobias', text: 'Tobias Língua-de-Prata, às ordens! Vendo de tudo e pergunto de nada. Mas, ah, que lugar bonito. E que calor agradável. De onde vem?' },
        { who: 'gisa', text: '…Mestra, o homem anda desenhando coisas num caderninho.' },
        { who: 'berta', text: 'Fique de olho. E enquanto isso, reforce as torres. Se ele for o que penso, a próxima horda vem guiada.' }
      ],
      goals: [{ k: 'upg', id: 'tower', v: 3 }, { k: 'worker', id: 'guard', v: 10 }, { k: 'waves', v: 4 }],
      unlocks: [],
      outro: [
        { who: 'gisa', text: 'Peguei! O caderno tem um mapa dos túneis, com um X em cima do ninho de Brasa.' },
        { who: 'tobias', text: 'Está bem, está bem! Ele me pagou em ouro. Valdrek tem um Cetro de Cinzas: um cetro que prende a vontade de qualquer dragão, mas só enquanto ele dorme.' },
        { who: 'berta', text: '"Só enquanto dorme". Então não vamos deixá-la dormir sozinha. Tobias, você fica na vila lavando panelas até a guerra acabar.' },
        { who: 'tobias', text: 'É… justo.' }
      ]
    },
    {
      id: 8, title: 'O Canto da Brasa',
      intro: [
        { who: 'berta', text: 'Meu avô cantava um hino de minas que acordava rocha adormecida. Se a pedra ouve, o dragão também ouve.' },
        { who: 'tonho', text: 'E se ela acordar brava?' },
        { who: 'berta', text: 'Aí a gente corre. Mas estou apostando que ela está esperando alguém cantar há muito tempo.' },
        { who: 'voce', text: '(Dica: com o Canto da Brasa, Brasa passa a soprar fogo. Quando a barra de sopro enche, use durante a horda para somar muito à defesa.)' }
      ],
      goals: [{ k: 'upg', id: 'song', v: 2 }, { k: 'upg', id: 'lair', v: 1 }, { k: 'stat', id: 'breaths', v: 1 }],
      unlocks: ['song'],
      breath: true,
      outro: [
        { who: 'narrador', text: 'O hino de Pedrafria rola pelo vale. Sob a terra, um olho âmbar se abre devagar.' },
        { who: 'brasa', text: 'Eu me lembro dessa canção. Os anões a cantavam quando ainda me chamavam de vizinha.' },
        { who: 'brasa', text: 'Fui a última da minha ninhada. Cansei de guerras e dormi para que a terra tivesse calor. Vocês cuidaram do meu sono sem saber meu nome. Chamem-me Brasa.' },
        { who: 'brasa', text: 'Posso soprar fogo quando pedirem. Mas cada sopro me custa um pedaço de mim. Alimentem-me e cuidem do meu ninho, e eu cuidarei do vale.' }
      ]
    },
    {
      id: 9, title: 'O Cerco de Cinzas',
      intro: [
        { who: 'gisa', text: 'Tem fumaça de acampamento por toda a serra. Contei trezentas fogueiras.' },
        { who: 'ulfo', text: 'Trezentas? Contei errado ou o mundo inteiro veio pra cá?' },
        { who: 'berta', text: 'A Coroa de Cinzas quer terminar isto de uma vez. Muralha alta, torres cheias, guardas bem armados, e peixe de sobra. Ninguém luta de barriga vazia.' }
      ],
      goals: [{ k: 'upg', id: 'wall', v: 7 }, { k: 'upg', id: 'tower', v: 5 }, { k: 'worker', id: 'guard', v: 14 }, { k: 'waves', v: 7 }],
      unlocks: [],
      outro: [
        { who: 'narrador', text: 'A última horda do cerco cai sobre a muralha como chuva de brasas. Quando a fumaça sobe, o inimigo foge. Mas uma silhueta alta permanece no alto da serra, sozinha.' },
        { who: 'valdrek', text: 'Pedrafria… Que bonito. Uma vila de brinquedo guardando um tesouro de deuses. Amanhã eu mesmo desço e pego o que é meu.' }
      ]
    },
    {
      id: 10, title: 'Valdrek, Lorde de Cinzas',
      intro: [
        { who: 'berta', text: 'Escutem, meus filhos de pedra. Perdemos a montanha, mas nunca nos perdemos uns dos outros. Hoje o vale não cai.' },
        { who: 'brasa', text: 'Enquanto houver fogo em mim, ele não passa. Mas me ajudem: um sopro na hora certa vale mais que cem escudos.' },
        { who: 'valdrek', text: 'Levantem o Cetro! Que o vale ouça o nome da Coroa de Cinzas!' },
        { who: 'voce', text: '(Dica: a horda final chega em poucos instantes. Prepare a defesa, alimente Brasa e guarde o sopro para quando Valdrek estiver na muralha.)' }
      ],
      goals: [{ k: 'boss' }],
      unlocks: [],
      boss: true,
      outro: [
        { who: 'narrador', text: 'O Cetro de Cinzas brilha em violeta quando Valdrek o ergue. Brasa solta um rugido que racha a serra e o cetro se despedaça em mil cacos.' },
        { who: 'valdrek', text: 'Impossível… ela estava dormindo…' },
        { who: 'brasa', text: 'Sonhando, Valdrek. Sonhando que alguém vinha cuidar de mim. E alguém veio.' },
        { who: 'narrador', text: 'A Coroa de Cinzas desaba sem líder. Os soldados largam as armas, e os que ainda podem andar pedem abrigo na vila.' }
      ]
    }
  ];

  const epilogue = [
    { who: 'narrador', text: 'O sol nasce sobre um vale de grama alta. Onde havia só três anões cansados, agora ecoam martelos, risadas e o canto de pescadores.' },
    { who: 'berta', text: 'Pedrafria não caiu. Só mudou de endereço.' },
    { who: 'brasa', text: 'Que nome terá esta vila, Mestra?' },
    { who: 'berta', text: 'O nome que o chão escolheu. Brasafunda: a vila onde o fogo mora fundo e aquece quem cuida dele.' },
    { who: 'ulfo', text: 'E se vier outra horda?' },
    { who: 'gisa', text: 'Então tem peixe, tem muralha e tem dragão. Que venham!' },
    { who: 'narrador', text: 'FIM DA HISTÓRIA. Mas o vale continua. Novas hordas virão, cada vez mais fortes. Até onde você leva Brasafunda?' }
  ];

  root.BF_STORY = { speakers: speakers, prologue: prologue, chapters: chapters, epilogue: epilogue };
})(typeof globalThis !== 'undefined' ? globalThis : window);
