import { sleep } from 'k6';
import { setup, consultarProdutos } from './fluxo.js';

export { setup };

export const options = {
  stages: [
    { duration: '30s', target: 10 }, // ramp-up
    { duration: '1m', target: 10 },  // carga sustentada
    { duration: '30s', target: 0 },  // ramp-down
  ],
  thresholds: {
    'http_req_failed{endpoint:products}': ['rate<0.01'],
    'duracao_produtos': ['p(95)<500'],
    'erros_produtos': ['rate<0.01'],
    checks: ['rate>0.99'],
  },
};

export default function (dados) {
  consultarProdutos(dados);
  sleep(1); // think time, em segundos
}