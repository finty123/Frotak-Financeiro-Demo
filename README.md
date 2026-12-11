# FrotaK Financeiro

Aplicação independente de demonstração local. As operações usam dados fictícios, calculam o saldo e os relatórios a partir dos mesmos registros e persistem no armazenamento deste navegador.

```powershell
npm.cmd ci
npm.cmd run dev
```

Abra http://127.0.0.1:5191. Para empacotar o app estático, execute `npm.cmd run build`.

A identidade visual e os controles foram copiados do FrotaK View. Navegação por hash permite abrir as telas em um servidor estático. A pasta `src/finance` contém o modelo em centavos, a amostra, o armazenamento e as telas. As operações são simulações. Use Configurações para restaurar a amostra.

