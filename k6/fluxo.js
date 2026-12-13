import http from 'k6/http';
import { check, fail } from 'k6';
import { SharedArray } from 'k6/data';
import { Rate, Trend } from 'k6/metrics';

const baseUrl = (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');

const termos = new SharedArray('termos de busca', () => {
  const dados = JSON.parse(open('./data/termos.json'));
  if (!Array.isArray(dados) || dados.length === 0) {
    throw new Error('A massa de termos deve ser um array não vazio');
  }
  return dados;
});

const errosProdutos = new Rate('erros_produtos');
const duracaoProdutos = new Trend('duracao_produtos', true);

export function setup() {
  const resposta = http.post(
    `${baseUrl}/auth/login`,
    JSON.stringify({
      email: __ENV.USER_EMAIL || 'admin@ecommerce.local',
      password: __ENV.USER_PASSWORD || '123456',
    }),
    { headers: { 'Content-Type': 'application/json' } }
  );

  if (!check(resposta, { 'login retornou 200': (r) => r.status === 200 })) {
    fail('Não foi possível autenticar no setup');
  }

  const token = resposta.json('token');
  if (!token) fail('O login não retornou um token');

  return { token };
}

export function consultarProdutos(dados) {
  const termo = termos[__ITER % termos.length];
  const resposta = http.get(
    `${baseUrl}/products?search=${encodeURIComponent(termo)}&limit=10`,
    {
      headers: { Authorization: `Bearer ${dados.token}` },
      tags: { endpoint: 'products' },
    }
  );

  const sucesso = check(resposta, {
    'produtos retornou 200': (r) => r.status === 200,
    'resposta contém lista': (r) =>
      r.status === 200 && Array.isArray(r.json('items')),
  });

  errosProdutos.add(!sucesso);
  duracaoProdutos.add(resposta.timings.duration);
}