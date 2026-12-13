import { setup, consultarProdutos } from './fluxo.js';

export { setup };

export const options = {
  scenarios: {
    consultas: {
      executor: 'constant-arrival-rate',
      rate: 10,
      timeUnit: '1s',
      duration: '1m',
      preAllocatedVUs: 20,
      maxVUs: 50,
    },
  },
  thresholds: {
    'http_req_failed{endpoint:products}': ['rate<0.01'],
    'duracao_produtos': ['p(95)<500'],
    'erros_produtos': ['rate<0.01'],
    dropped_iterations: ['count==0'],
  },
};

export default function (dados) {
  consultarProdutos(dados);
}