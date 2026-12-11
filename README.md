# Confraria on the Beach

App da viagem da turma, publicado em https://confraria.onmoov.com.br pelo GitHub Pages.

- Este repositório tem só o código, a ilustração e o vídeo da capa. Nomes, endereço, fotos e lançamentos não ficam aqui.
- Os dados ficam no Supabase (projeto `celular-da-irma`, tabelas e funções com prefixo `cb_`, bucket `confraria`). O app só lê e grava pelas funções `cb_*`, que conferem o código da turma.
- O acesso é pelo link com o código da turma. Sem o código o app não abre.
- Previsão do tempo: Open-Meteo, lida pelo navegador a cada meia hora.
- Publicar: qualquer push na `main` atualiza o site.
