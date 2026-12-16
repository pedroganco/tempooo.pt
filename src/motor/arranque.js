// Os motores da maqueta, por ordem. Cada um publica-se em window (Ponto, SOM, Pingo, Foto, PARTILHA, VIDA, MORFOSE, LIVRO)
// e mexe diretamente no HTML de marcacao.ts. Só corre no browser.
import './icones';
import './componentes';
import './som';
import '../../marca/mascote';
import './fotografia';
import './partilha';
import './mp4';
import './morfose';
import './exemplo';
import './pontos';
import './livro';

// Os acontecimentos vêm à parte, para se poderem substituir por uma base maior sem tocar no resto.
import('./factos').then(() => window.PARTILHA.atualizar());
