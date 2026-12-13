import http from 'k6/http';
import { check } from 'k6';
import exec from 'k6/execution';

const baseUrl = (__ENV.BASE_URL || 'http://localhost:3000').replace(/\/$/, '');
const runId = __ENV.TEST_RUN_ID;

if (!runId) throw new Error('Informe TEST_RUN_ID para esta execução');

export const options = {
  vus: 2,
  iterations: 10,
  thresholds: {
    checks: ['rate==1'],
    http_req_failed: ['rate==0'],
  },
};

export default function () {
  const email = `teste-${runId}-${exec.vu.idInTest}-${__ITER}@example.local`;

  const resposta = http.post(
    `${baseUrl}/auth/register`,
    JSON.stringify({ name: 'Usuario Teste', email, password: '123456' }),
    { headers: { 'Content-Type': 'application/json' } }
  );

  check(resposta, {
    'usuário criado': (r) => r.status === 201,
    'email retornado corresponde': (r) =>
      r.status === 201 && r.json('user.email') === email,
  });
}