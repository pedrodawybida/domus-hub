const fs = require('fs');

const curitibaBairros = [
  'abranches', 'agua-verde', 'ahu', 'alto-boqueirao', 'alto-da-gloria',
  'alto-da-xv', 'atuba', 'augusta', 'bacacheri', 'bairro-alto', 'barreirinha',
  'batel', 'boa-vista', 'bom-retiro', 'boqueirao', 'butiatuvinha', 'cabral',
  'cachoeira', 'cajuru', 'campina-do-siqueira', 'campo-comprido', 'campo-de-santana',
  'capao-da-imbuia', 'capao-raso', 'cascatinha', 'centro', 'centro-civico',
  'cidade-industrial', 'cristo-rei', 'fanny', 'fazendinha', 'ganchinho',
  'guabirotuba', 'guaira', 'hauer', 'hugo-lange', 'jardim-das-americas',
  'jardim-botanico', 'jardim-social', 'juveve', 'lamenha-pequena', 'lindoia',
  'merces', 'mossungue', 'novo-mundo', 'orleans', 'parolin', 'passauna',
  'pilarzinho', 'pinheirinho', 'portao', 'prado-velho', 'reboucas', 'riviera',
  'santa-candida', 'santa-felicidade', 'santa-quiteria', 'santo-inacio', 'sao-braz',
  'sao-francisco', 'sao-joao', 'sao-lourenco', 'sao-miguel', 'seminario',
  'sitio-cercado', 'taboao', 'taruma', 'tatuquara', 'tingui', 'uberaba',
  'umbara', 'vila-izabel', 'vista-alegre', 'xaxim'
];

const rmcCities = {
  'sao-jose-dos-pinhais': [
    'afonso-pena', 'aguas-belas', 'aristocrata', 'aviacao', 'boneca-do-iguacu',
    'borda-do-campo', 'campina-do-taquaral', 'centro', 'cidade-jardim', 'colonia-rio-grande',
    'contenda', 'costeira', 'del-rey', 'dom-rodrigo', 'guatube', 'ina', 'ipe',
    'italy', 'jurema', 'marcos-moura', 'ouro-fino', 'parque-da-fonte',
    'pedro-moro', 'quississana', 'rio-pequeno', 'sao-cristovao', 'sao-domingos',
    'sao-pedro'
  ],
  'colombo': [
    'alto-da-cruz', 'atuba', 'bocaiva', 'campo-pequeno', 'centro', 'fatima',
    'guaraituba', 'maracana', 'monza', 'osasco', 'paloma', 'rio-verde',
    'roca-grande', 'sao-gabriel'
  ],
  'fazenda-rio-grande': [
    'estados', 'eucaliptos', 'gralha-azul', 'iguacu', 'nacoes', 'pioneiros',
    'santa-terezinha', 'sao-sebastiao'
  ],
  'pinhais': [
    'alphaville-graciosa', 'alto-taruma', 'atuba', 'centro', 'emiliano-perneta',
    'estancia-pinhais', 'jardim-amelia', 'jardim-claudia', 'maria-antonieta',
    'pineville', 'vargem-grande', 'weissopolis'
  ],
  'araucaria': [
    'barigui', 'cachoeira', 'campina-da-barra', 'capela-velha', 'centro',
    'chapada', 'costeira', 'estacao', 'fazenda-velha', 'iguacu',
    'porto-das-laranjeiras', 'sabia', 'thomaz-coelho', 'tindiquera'
  ],
  'almirante-tamandare': [
    'cachoeira', 'campina-do-arruda', 'centro', 'graziela', 'tangua', 'tranqueira'
  ],
  'piraquara': [
    'centro', 'guarituba', 'planta-deodoro', 'santa-monica'
  ],
  'campo-largo': [
    'centro', 'ferraria', 'itaqui', 'ouro-verde', 'rondinha', 'vila-bancaria'
  ]
};

// Cidades menores da RMC, para buscar pela cidade toda se não houver bairro especificado
const outrasCidades = [
  'campina-grande-do-sul', 'quatro-barras', 'campo-magro', 'mandirituba',
  'rio-branco-do-sul', 'itaperucu', 'balsa-nova', 'bocaiuva-do-sul',
  'contenda', 'quitandinha', 'tijucas-do-sul', 'agudos-do-sul', 'cerro-azul',
  'doutor-ulysses', 'lapa', 'pien', 'tunas-do-parana', 'campo-do-tenente',
  'rio-negro'
];

let finalArray = [];

curitibaBairros.forEach(bairro => {
  finalArray.push(`'pr+curitiba++${bairro}'`);
});

Object.entries(rmcCities).forEach(([cidade, bairros]) => {
  bairros.forEach(bairro => {
    finalArray.push(`'pr+${cidade}++${bairro}'`);
  });
});

outrasCidades.forEach(cidade => {
  finalArray.push(`'pr+${cidade}'`);
});

const fileContent = `// Arquivo gerado automaticamente
// Lista das localizações que nosso robô vai varrer.
// O formato para o Zap Imóveis usa \`estado+cidade++bairro\`.

export const TARGET_LOCATIONS = [
  ${finalArray.join(',\n  ')}
];
`;

fs.writeFileSync('scraper/locations.ts', fileContent, 'utf-8');
console.log('scraper/locations.ts updated successfully with ' + finalArray.length + ' locations.');
