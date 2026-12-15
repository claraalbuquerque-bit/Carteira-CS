const sb = supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

const $ = id => document.getElementById(id);

function mostrarTela(tela) {
  ['tela-login', 'tela-pendente', 'tela-app'].forEach(t => $(t).hidden = (t !== tela));
}

// Envia o link de acesso. shouldCreateUser: false impede que um desconhecido crie conta.
$('btn-enviar').addEventListener('click', async () => {
  const email = $('email').value.trim();
  const msg = $('msg-login');
  msg.className = 'msg';
  if (!email) { msg.textContent = 'Digite seu e-mail.'; return; }

  $('btn-enviar').disabled = true;
  const { error } = await sb.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: window.location.href.split('#')[0] }
  });
  $('btn-enviar').disabled = false;

  if (error) {
    msg.className = 'msg erro';
    msg.textContent = 'Não foi possível enviar o link. Verifique se o e-mail foi autorizado.';
  } else {
    msg.textContent = 'Se o e-mail estiver autorizado, o link de acesso já foi enviado. Confira sua caixa de entrada.';
  }
});

// Verifica se o usuário logado foi aprovado
async function verificarAcesso() {
  const { data: { user } } = await sb.auth.getUser();
  if (!user) { mostrarTela('tela-login'); return; }

  const { data: perfil, error } = await sb
    .from('usuarios')
    .select('nome, email, perfil, ativo')
    .eq('id', user.id)
    .single();

  if (error || !perfil || !perfil.ativo) {
    mostrarTela('tela-pendente');
    return;
  }

  $('info-usuario').textContent = `Logado como ${perfil.email} (${perfil.perfil})`;
  mostrarTela('tela-app');
  carregarClientes();
}

async function carregarClientes() {
  const { data, error } = await sb.from('clientes').select('codigo, nome, regional, status').order('nome');
  if (error) { $('lista').textContent = 'Erro ao carregar clientes.'; return; }
  $('lista').innerHTML = data.length
    ? data.map(c => `<p>${c.nome} (${c.codigo}) · ${c.regional ?? '-'} · ${c.status ?? '-'}</p>`).join('')
    : '<p>Nenhum cliente cadastrado ainda.</p>';
}

$('btn-sair').addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); });
$('btn-sair-pendente').addEventListener('click', async () => { await sb.auth.signOut(); location.reload(); });

// Reage quando o usuário volta pelo link do e-mail
sb.auth.onAuthStateChange((event) => {
  if (event === 'SIGNED_IN') verificarAcesso();
});

verificarAcesso();
