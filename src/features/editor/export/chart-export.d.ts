declare module 'virtual:chart-export' {
  const chart: { license: string } & ({ script: string } | { url: string })
  export default chart
}
