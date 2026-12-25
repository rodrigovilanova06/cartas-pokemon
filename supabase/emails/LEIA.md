# Emails da Supabase
Colar em Authentication > Emails > Templates (só dá para editar com SMTP próprio ligado).
- `confirmar.html`: Confirm sign up. Assunto: `PKM Community: {{ .Token }}`
- `recuperar.html`: Reset password. Assunto: `PKM Community: {{ .Token }}`
O idioma vem de `user_metadata.idioma`, gravado pela app ao criar conta. Sem idioma, sai em português.
