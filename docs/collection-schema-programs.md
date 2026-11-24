{
    _id: ObjectId('666c958418e9a22e37d3ecd1'),
    code: 'CAD_PROGRAMAS',
    finished: true,
    reviewed: true,
    situationCode: '004A',
    type: '014C',
    process: '161C',
    firstFilterRequired: false,
    labels: [
      {
        label: 'Programas',
        language: '916PT-BR'
      }
    ],
    auditory: {
      changeOperator: 'Admin',
      changeDate: ISODate('2026-09-15T13:05:01.583Z')
    },
    sqlInstruction: {
      tableName: 'programs',
      tableJoins: [],
      fields: [
        {
          name: 'code',
          alias: 'Código',
          fieldtype: '918TX',
          required: true,
          search: true,
          grid: true,
          primary: true,
          order: NumberInt('1'),
          editmode: '919SL',
          insertmode: '919LE',
          list: [],
          length: NumberInt('50'),
          tabs: [],
          filterSwitchCase: [],
          noFilter: false
        },
        {
          name: 'name',
          alias: 'Nome do Programa',
          fieldtype: '918TX',
          required: true,
          search: true,
          grid: true,
          primary: false,
          order: NumberInt('2'),
          editmode: '919LE',
          insertmode: '919LE',
          list: [],
          length: NumberInt('100'),
          tabs: [],
          filterSwitchCase: [],
          noFilter: false
        },
        {
          name: 'active',
          alias: 'Ativo',
          fieldtype: '918CKB',
          required: false,
          search: true,
          grid: true,
          primary: false,
          order: NumberInt('3'),
          editmode: '919LE',
          insertmode: '919LE',
          tabs: []
        },
        {
          name: 'company',
          alias: 'Empresa',
          fieldtype: '918TX',
          required: true,
          search: true,
          grid: true,
          primary: false,
          order: NumberInt('4'),
          editmode: '919LE',
          insertmode: '919LE',
          list: [],
          length: NumberInt('50'),
          tabs: [],
          filterSwitchCase: [],
          noFilter: false
        },
        {
          name: 'websiteAlias',
          alias: 'Website Alias',
          fieldtype: '918TX',
          required: true,
          search: true,
          grid: true,
          primary: false,
          order: NumberInt('5'),
          editmode: '919LE',
          insertmode: '919LE',
          list: [],
          length: NumberInt('50'),
          tabs: [],
          filterSwitchCase: [],
          noFilter: false
        },
        {
          name: 'regulament',
          alias: 'Regulamento',
          fieldtype: '918TA',
          required: false,
          search: false,
          grid: false,
          primary: false,
          order: NumberInt('6'),
          editmode: '919LE',
          insertmode: '919LE',
          tabs: []
        },
        {
          name: 'termMembership',
          alias: 'Termo de Adesão',
          fieldtype: '918TA',
          required: false,
          search: false,
          grid: false,
          primary: false,
          order: NumberInt('7'),
          editmode: '919LE',
          insertmode: '919LE',
          tabs: []
        },
        {
          name: 'startDate',
          alias: 'Data Inicial',
          fieldtype: '918DT',
          required: false,
          search: true,
          grid: true,
          primary: false,
          order: NumberInt('8'),
          editmode: '919LE',
          insertmode: '919LE',
          tabs: []
        },
        {
          name: 'endDate',
          alias: 'Data Final',
          fieldtype: '918DT',
          required: false,
          search: true,
          grid: true,
          primary: false,
          order: NumberInt('9'),
          editmode: '919LE',
          insertmode: '919LE',
          tabs: []
        },
        {
          name: 'createdAt',
          alias: 'Data de Criação',
          fieldtype: '918DT',
          required: false,
          search: false,
          grid: true,
          primary: false,
          order: NumberInt('10'),
          editmode: '919SL',
          insertmode: '919NE',
          tabs: []
        },
        {
          name: 'updatedAt',
          alias: 'Última Atualização',
          fieldtype: '918DT',
          required: false,
          search: false,
          grid: true,
          primary: false,
          order: NumberInt('11'),
          editmode: '919SL',
          insertmode: '919NE',
          tabs: [],
          filterSwitchCase: [],
          noFilter: true
        },
        {
          name: 'allowTargeting',
          alias: 'Permitir segmentação',
          fieldtype: '918OBJ',
          required: false,
          primary: false,
          order: NumberInt('12'),
          editmode: '919LE',
          insertmode: '919LE',
          subFields: [
            {
              name: 'enabledAllowTargeting',
              alias: 'Ativar?',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('1')
            }
          ]
        },
        {
          name: 'allowChallenges',
          alias: 'Permitir desafios',
          fieldtype: '918OBJ',
          required: false,
          primary: false,
          order: NumberInt('13'),
          editmode: '919LE',
          insertmode: '919LE',
          subFields: [
            {
              name: 'enabled',
              alias: 'Ativar?',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('1')
            }
          ]
        },
        {
          name: 'allowExternalRegistration',
          alias: 'Permitir cadastro externo',
          fieldtype: '918OBJ',
          required: false,
          primary: false,
          order: NumberInt('14'),
          editmode: '919LE',
          insertmode: '919LE',
          subFields: [
            {
              name: 'enabled',
              alias: 'Ativar?',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('1')
            },
            {
              name: 'requirePreApprobation',
              alias: 'Requer pré-aprovação?',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('2')
            }
          ]
        },
        {
          name: 'preLoggedRegistration',
          alias: 'Cadastro Pré-Logado',
          fieldtype: '918OBJ',
          required: false,
          primary: false,
          order: NumberInt('15'),
          editmode: '919LE',
          insertmode: '919LE',
          subFields: [
            {
              name: 'enabled',
              alias: 'Ativar?',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('1')
            },
            {
              name: 'requirePreApprobation',
              alias: 'Requer pré-aprovação?',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('2')
            }
          ]
        },
        {
          name: 'preRegistration',
          alias: 'Pré-Cadastro',
          fieldtype: '918OBJ',
          required: false,
          primary: false,
          order: NumberInt('15'),
          editmode: '919LE',
          insertmode: '919LE',
          subFields: [
            {
              name: 'enabled',
              alias: 'Ativar?',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('1')
            },
            {
              name: 'participantCreateAccessInfo',
              alias: 'Participante cria info de acesso?',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('2')
            },
            {
              name: 'accessInfoCommunicationChannel',
              alias: 'Canal de comunicação',
              fieldtype: '918OBJ',
              subFields: [
                {
                  name: 'email',
                  alias: 'E-mail',
                  fieldtype: '918CKB',
                  required: false
                },
                {
                  name: 'sms',
                  alias: 'SMS',
                  fieldtype: '918CKB',
                  required: false
                }
              ]
            },
            {
              name: 'accessKeys',
              alias: 'Chaves de acesso',
              fieldtype: '918ARR_OBJ',
              subFields: [
                {
                  name: 'name',
                  alias: 'Nome',
                  fieldtype: '918TX',
                  required: false
                },
                {
                  name: 'label',
                  alias: 'Rótulo',
                  fieldtype: '918TX',
                  required: false
                },
                {
                  name: 'mask',
                  alias: 'Máscara',
                  fieldtype: '918TX',
                  required: false
                }
              ]
            }
          ]
        },
        {
          name: 'segmentations',
          alias: 'Segmentações',
          fieldtype: '918ARR_OBJ',
          required: false,
          primary: false,
          order: NumberInt('16'),
          editmode: '919LE',
          insertmode: '919LE',
          subFields: [
            {
              name: 'categoryName',
              alias: 'Nome da Categoria',
              fieldtype: '918TX',
              required: false,
              order: NumberInt('1'),
              length: NumberInt('100')
            },
            {
              name: 'code',
              alias: 'Código',
              fieldtype: '918TX',
              required: false,
              order: NumberInt('2'),
              length: NumberInt('50')
            },
            {
              name: 'field',
              alias: 'Campo',
              fieldtype: '918TX',
              required: false,
              order: NumberInt('3'),
              length: NumberInt('100')
            },
            {
              name: 'typeOfAssessment',
              alias: 'Tipo de Avaliação',
              fieldtype: '918LKB',
              required: false,
              order: NumberInt('4'),
              list: [
                {
                  id: 'internal',
                  description: 'Interno (internal)'
                },
                {
                  id: 'external',
                  description: 'Externo (external)'
                }
              ]
            },
            {
              name: 'subcategories',
              alias: 'Subcategorias',
              fieldtype: '918ARR_OBJ',
              required: false,
              order: NumberInt('5'),
              subFields: [
                {
                  name: 'code',
                  alias: 'Código',
                  fieldtype: '918TX',
                  required: false,
                  order: NumberInt('1'),
                  length: NumberInt('50')
                },
                {
                  name: 'name',
                  alias: 'Nome',
                  fieldtype: '918TX',
                  required: false,
                  order: NumberInt('2'),
                  length: NumberInt('100')
                },
                {
                  name: 'order',
                  alias: 'Ordem',
                  fieldtype: '918NR',
                  required: false,
                  order: NumberInt('3')
                },
                {
                  name: 'benefits',
                  alias: 'Benefícios',
                  fieldtype: '918ARR_OBJ',
                  required: false,
                  order: NumberInt('4'),
                  subFields: [
                    {
                      name: 'type',
                      alias: 'Tipo de Benefício',
                      fieldtype: '918LKB',
                      required: false,
                      order: NumberInt('1'),
                      list: [
                        {
                          id: 'external',
                          description: 'Externo (external)'
                        },
                        {
                          id: 'loyalty',
                          description: 'Loyalty'
                        },
                        {
                          id: 'rewardhub',
                          description: 'Reward Hub'
                        }
                      ]
                    },
                    {
                      name: 'name',
                      alias: 'Nome',
                      fieldtype: '918TX',
                      required: false,
                      order: NumberInt('2'),
                      length: NumberInt('100')
                    },
                    {
                      name: 'value',
                      alias: 'Valor',
                      fieldtype: '918TX',
                      required: false,
                      order: NumberInt('3'),
                      length: NumberInt('255')
                    },
                    {
                      name: 'loyaltyMultiplierCount',
                      alias: 'Multiplicador de Pontos',
                      fieldtype: '918NR',
                      required: false,
                      order: NumberInt('4')
                    }
                  ]
                },
                {
                  name: 'rules',
                  alias: 'Regras',
                  fieldtype: '918ARR_OBJ',
                  required: false,
                  order: NumberInt('5'),
                  subFields: [
                    {
                      name: 'name',
                      alias: 'Nome da Regra',
                      fieldtype: '918TX',
                      required: false,
                      order: NumberInt('1'),
                      length: NumberInt('100')
                    },
                    {
                      name: 'label',
                      alias: 'Rótulo',
                      fieldtype: '918TX',
                      required: false,
                      order: NumberInt('2'),
                      length: NumberInt('100')
                    },
                    {
                      name: 'successLabel',
                      alias: 'Rótulo de Sucesso',
                      fieldtype: '918TX',
                      required: false,
                      order: NumberInt('3'),
                      length: NumberInt('100')
                    },
                    {
                      name: 'failLabel',
                      alias: 'Rótulo de Falha',
                      fieldtype: '918TX',
                      required: false,
                      order: NumberInt('4'),
                      length: NumberInt('100')
                    },
                    {
                      name: 'comparator',
                      alias: 'Comparador',
                      fieldtype: '918TX',
                      required: false,
                      order: NumberInt('5'),
                      length: NumberInt('20')
                    },
                    {
                      name: 'value',
                      alias: 'Valor',
                      fieldtype: '918TX',
                      required: false,
                      order: NumberInt('6'),
                      length: NumberInt('255')
                    },
                    {
                      name: 'equivalentPercentage',
                      alias: 'Percentual Equivalente',
                      fieldtype: '918NR',
                      required: false,
                      order: NumberInt('7')
                    }
                  ]
                }
              ]
            }
          ]
        },
        {
          name: 'challenges',
          alias: 'Desafios',
          fieldtype: '918ARR_OBJ',
          required: false,
          primary: false,
          order: NumberInt('17'),
          editmode: '919LE',
          insertmode: '919LE',
          subFields: [
            {
              name: 'code',
              alias: 'Código',
              fieldtype: '918TX',
              required: false,
              order: NumberInt('1'),
              length: NumberInt('50')
            },
            {
              name: 'name',
              alias: 'Nome do Desafio',
              fieldtype: '918TX',
              required: false,
              order: NumberInt('2'),
              length: NumberInt('100')
            },
            {
              name: 'description',
              alias: 'Descrição',
              fieldtype: '918TA',
              required: false,
              order: NumberInt('3')
            },
            {
              name: 'mandatoryParticipate',
              alias: 'Participação Obrigatória?',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('4')
            },
            {
              name: 'startDate',
              alias: 'Data Inicial',
              fieldtype: '918DT',
              required: false,
              order: NumberInt('5')
            },
            {
              name: 'endDate',
              alias: 'Data Final',
              fieldtype: '918DT',
              required: false,
              order: NumberInt('6')
            },
            {
              name: 'objectives',
              alias: 'Objetivos',
              fieldtype: '918ARR_OBJ',
              required: false,
              order: NumberInt('7'),
              subFields: [
                {
                  name: 'code',
                  alias: 'Código',
                  fieldtype: '918TX',
                  required: false,
                  order: NumberInt('1'),
                  length: NumberInt('50')
                },
                {
                  name: 'title',
                  alias: 'Título',
                  fieldtype: '918TX',
                  required: false,
                  order: NumberInt('2'),
                  length: NumberInt('100')
                },
                {
                  name: 'description',
                  alias: 'Descrição',
                  fieldtype: '918TA',
                  required: false,
                  order: NumberInt('3')
                },
                {
                  name: 'order',
                  alias: 'Ordem',
                  fieldtype: '918NR',
                  required: false,
                  order: NumberInt('4')
                },
                {
                  name: 'prize',
                  alias: 'Prêmio',
                  fieldtype: '918OBJ',
                  required: false,
                  order: NumberInt('5'),
                  subFields: [
                    {
                      name: 'type',
                      alias: 'Tipo de Prêmio',
                      fieldtype: '918LKB',
                      required: false,
                      order: NumberInt('1'),
                      list: [
                        {
                          id: 'external',
                          description: 'Externo (external)'
                        },
                        {
                          id: 'loyalty',
                          description: 'Loyalty'
                        },
                        {
                          id: 'rewardhub',
                          description: 'Reward Hub'
                        }
                      ]
                    },
                    {
                      name: 'name',
                      alias: 'Nome',
                      fieldtype: '918TX',
                      required: false,
                      order: NumberInt('2'),
                      length: NumberInt('100')
                    },
                    {
                      name: 'value',
                      alias: 'Valor',
                      fieldtype: '918TX',
                      required: false,
                      order: NumberInt('3'),
                      length: NumberInt('255')
                    }
                  ]
                },
                {
                  name: 'requirements',
                  alias: 'Requisitos',
                  fieldtype: '918ARR_OBJ',
                  required: false,
                  order: NumberInt('6'),
                  subFields: [
                    {
                      name: 'field',
                      alias: 'Campo',
                      fieldtype: '918TX',
                      required: false,
                      order: NumberInt('1'),
                      length: NumberInt('100')
                    },
                    {
                      name: 'comparator',
                      alias: 'Comparador',
                      fieldtype: '918TX',
                      required: false,
                      order: NumberInt('2'),
                      length: NumberInt('20')
                    },
                    {
                      name: 'value',
                      alias: 'Valor',
                      fieldtype: '918TX',
                      required: false,
                      order: NumberInt('3'),
                      length: NumberInt('255')
                    },
                    {
                      name: 'equivalentPercentage',
                      alias: 'Percentual Equivalente',
                      fieldtype: '918NR',
                      required: false,
                      order: NumberInt('4')
                    },
                    {
                      name: 'successLabel',
                      alias: 'Rótulo de Sucesso',
                      fieldtype: '918TX',
                      required: false,
                      order: NumberInt('5'),
                      length: NumberInt('100')
                    },
                    {
                      name: 'failLabel',
                      alias: 'Rótulo de Falha',
                      fieldtype: '918TX',
                      required: false,
                      order: NumberInt('6'),
                      length: NumberInt('100')
                    },
                    {
                      name: 'label',
                      alias: 'Rótulo (Número)',
                      fieldtype: '918NR',
                      required: false,
                      order: NumberInt('7')
                    }
                  ]
                }
              ]
            },
            {
              name: 'elegibilityCriterias',
              alias: 'Critérios de Elegibilidade',
              fieldtype: '918ARR_OBJ',
              required: false,
              order: NumberInt('8'),
              subFields: [
                {
                  name: 'type',
                  alias: 'Tipo',
                  fieldtype: '918LKB',
                  required: false,
                  order: NumberInt('1'),
                  list: [
                    {
                      id: 'external',
                      description: 'Externo (external)'
                    },
                    {
                      id: 'internal',
                      description: 'Interno (internal)'
                    }
                  ]
                },
                {
                  name: 'field',
                  alias: 'Campo',
                  fieldtype: '918TX',
                  required: false,
                  order: NumberInt('2'),
                  length: NumberInt('100')
                },
                {
                  name: 'comparator',
                  alias: 'Comparador',
                  fieldtype: '918TX',
                  required: false,
                  order: NumberInt('3'),
                  length: NumberInt('20')
                },
                {
                  name: 'value',
                  alias: 'Valor',
                  fieldtype: '918TX',
                  required: false,
                  order: NumberInt('4'),
                  length: NumberInt('255')
                },
                {
                  name: 'labelValue',
                  alias: 'Rótulo do Valor',
                  fieldtype: '918TX',
                  required: false,
                  order: NumberInt('5'),
                  length: NumberInt('100')
                },
                {
                  name: 'labelField',
                  alias: 'Rótulo do Campo',
                  fieldtype: '918TX',
                  required: false,
                  order: NumberInt('6'),
                  length: NumberInt('100')
                }
              ]
            }
          ]
        },
        {
          name: 'registrationFields',
          alias: 'Campos de Cadastro',
          fieldtype: '918ARR_OBJ',
          required: false,
          primary: false,
          order: NumberInt('18'),
          editmode: '919LE',
          insertmode: '919LE',
          subFields: [
            {
              name: 'type',
              alias: 'Tipo',
              fieldtype: '918LKB',
              required: false,
              order: NumberInt('1'),
              list: [
                {
                  id: 'Customizado',
                  description: 'Customizado'
                },
                {
                  id: 'Propriedade',
                  description: 'Propriedade'
                }
              ]
            },
            {
              name: 'label',
              alias: 'Rótulo',
              fieldtype: '918TX',
              required: false,
              order: NumberInt('2'),
              length: NumberInt('100')
            },
            {
              name: 'name',
              alias: 'Nome do Campo',
              fieldtype: '918TX',
              required: false,
              order: NumberInt('3'),
              length: NumberInt('50')
            },
            {
              name: 'mask',
              alias: 'Máscara',
              fieldtype: '918TX',
              required: false,
              order: NumberInt('4'),
              length: NumberInt('50')
            }
          ]
        },
        {
          name: 'sectionVisibility',
          alias: 'Visibilidade das Seções',
          fieldtype: '918OBJ',
          required: false,
          primary: false,
          order: NumberInt('19'),
          editmode: '919LE',
          insertmode: '919LE',
          subFields: [
            {
              name: 'campaignActive',
              alias: 'Campanha Ativa',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('1'),
              value: true,
              defaultValue: true,
              list: [
                {
                  id: true,
                  description: 'checked'
                },
                {
                  id: false,
                  description: 'unchecked'
                }
              ]
            },
            {
              name: 'howToParticipate',
              alias: 'Como Participar',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('2'),
              value: true,
              defaultValue: true,
              list: [
                {
                  id: true,
                  description: 'checked'
                },
                {
                  id: false,
                  description: 'unchecked'
                }
              ]
            },
            {
              name: 'regulation',
              alias: 'Regulamento',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('3'),
              value: true,
              defaultValue: true,
              list: [
                {
                  id: true,
                  description: 'checked'
                },
                {
                  id: false,
                  description: 'unchecked'
                }
              ]
            },
            {
              name: 'pointsReport',
              alias: 'Extrato de Pontos',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('4'),
              value: true,
              defaultValue: true,
              list: [
                {
                  id: true,
                  description: 'checked'
                },
                {
                  id: false,
                  description: 'unchecked'
                }
              ]
            },
            {
              name: 'ranking',
              alias: 'Ranking',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('5'),
              value: true,
              defaultValue: true,
              list: [
                {
                  id: true,
                  description: 'checked'
                },
                {
                  id: false,
                  description: 'unchecked'
                }
              ]
            },
            {
              name: 'segmentation',
              alias: 'Segmentação',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('6'),
              value: true,
              defaultValue: true,
              list: [
                {
                  id: true,
                  description: 'checked'
                },
                {
                  id: false,
                  description: 'unchecked'
                }
              ]
            }
          ]
        },
        {
          name: 'talkToUs',
          alias: 'Fale Conosco',
          fieldtype: '918OBJ',
          required: false,
          primary: false,
          order: NumberInt('20'),
          editmode: '919LE',
          insertmode: '919LE',
          subFields: [
            {
              name: 'status',
              alias: 'Ativar Fale Conosco?',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('1')
            },
            {
              name: 'sendMail',
              alias: 'Enviar E-mail?',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('2'),
              dependsFrom: {
                field: 'status',
                value: 'true'
              }
            },
            {
              name: 'phoneContact',
              alias: 'Telefone de Contato',
              fieldtype: '918TX',
              required: false,
              order: NumberInt('3'),
              length: NumberInt('50'),
              dependsFrom: {
                field: 'status',
                value: 'true'
              }
            },
            {
              name: 'contactMail',
              alias: 'E-mails de Contato',
              fieldtype: '918ARR_OBJ',
              required: false,
              order: NumberInt('4'),
              dependsFrom: {
                field: 'status',
                value: 'true'
              },
              subFields: [
                {
                  name: 'email',
                  alias: 'E-mail',
                  fieldtype: '918TX',
                  required: false,
                  order: NumberInt('1'),
                  length: NumberInt('100')
                }
              ]
            }
          ]
        },
        {
          name: 'loginSocial',
          alias: 'Login Social',
          fieldtype: '918OBJ',
          required: false,
          primary: false,
          order: NumberInt('21'),
          editmode: '919LE',
          insertmode: '919LE',
          subFields: [
            {
              name: 'msal',
              alias: 'Microsoft (MSAL)',
              fieldtype: '918OBJ',
              required: false,
              order: NumberInt('1'),
              subFields: [
                {
                  name: 'enabled',
                  alias: 'Ativar Microsoft (MSAL)?',
                  fieldtype: '918CKB',
                  required: false,
                  order: NumberInt('1')
                },
                {
                  name: 'clientId',
                  alias: 'Client ID',
                  fieldtype: '918TX',
                  required: false,
                  order: NumberInt('2'),
                  length: NumberInt('150'),
                  dependsFrom: {
                    field: 'enabled',
                    value: 'true'
                  }
                },
                {
                  name: 'clientSecret',
                  alias: 'Client Secret',
                  fieldtype: '918TX',
                  required: false,
                  order: NumberInt('3'),
                  length: NumberInt('255'),
                  dependsFrom: {
                    field: 'enabled',
                    value: 'true'
                  }
                },
                {
                  name: 'tenantId',
                  alias: 'Tenant ID',
                  fieldtype: '918TX',
                  required: false,
                  order: NumberInt('4'),
                  length: NumberInt('150'),
                  dependsFrom: {
                    field: 'enabled',
                    value: 'true'
                  }
                },
                {
                  name: 'redirectUri',
                  alias: 'Redirect URI',
                  fieldtype: '918TX',
                  required: false,
                  order: NumberInt('5'),
                  length: NumberInt('255'),
                  dependsFrom: {
                    field: 'enabled',
                    value: 'true'
                  }
                }
              ]
            }
          ]
        },
        {
          name: 'loyaltyProgramCode',
          alias: 'Código do Programa Loyalty',
          fieldtype: '918TX',
          required: false,
          search: false,
          grid: false,
          primary: false,
          order: NumberInt('22'),
          editmode: '919SL',
          insertmode: '919NE',
          length: NumberInt('50')
        },
        {
          name: 'loyaltyProductCode',
          alias: 'Código do Produto Loyalty',
          fieldtype: '918TX',
          required: false,
          search: false,
          grid: false,
          primary: false,
          order: NumberInt('23'),
          editmode: '919SL',
          insertmode: '919NE',
          length: NumberInt('50')
        },
        {
          name: 'loyaltyExternalEventCode',
          alias: 'Código do Evento Externo Loyalty',
          fieldtype: '918TX',
          required: false,
          search: false,
          grid: false,
          primary: false,
          order: NumberInt('24'),
          editmode: '919SL',
          insertmode: '919NE',
          length: NumberInt('50')
        },
        {
          name: 'loyalty',
          alias: 'Dados Loyalty',
          fieldtype: '918OBJ',
          required: false,
          primary: false,
          order: NumberInt('25'),
          editmode: '919SL',
          insertmode: '919LE',
          subFields: [
            {
              name: 'organization',
              alias: 'Organização',
              fieldtype: '918TX',
              required: false,
              order: NumberInt('1'),
              editmode: '919SL',
              insertmode: '919NE',
              length: NumberInt('100')
            },
            {
              name: 'accountPartner',
              alias: 'Parceiro de Conta',
              fieldtype: '918TX',
              required: false,
              order: NumberInt('2'),
              editmode: '919SL',
              insertmode: '919NE',
              length: NumberInt('100')
            },
            {
              name: 'redemptionPartners',
              alias: 'Parceiros de Resgate',
              fieldtype: '918ARR_OBJ',
              required: false,
              order: NumberInt('3'),
              editmode: '919SL',
              insertmode: '919NE',
              subFields: [
                {
                  name: 'partner',
                  alias: 'Parceiro',
                  fieldtype: '918TX',
                  required: false,
                  order: NumberInt('1'),
                  editmode: '919SL',
                  length: NumberInt('100')
                }
              ]
            },
            {
              name: 'userExternalAuthentication',
              alias: 'Autenticação Externa do Usuário',
              fieldtype: '918CKB',
              required: false,
              order: NumberInt('4'),
              editmode: '919SL',
              insertmode: '919NE',
              defaultValue: false
            },
            {
              name: 'pointCostId',
              alias: 'ID Custo do Ponto',
              fieldtype: '918TX',
              required: false,
              order: NumberInt('5'),
              editmode: '919SL',
              insertmode: '919NE',
              length: NumberInt('50')
            },
            {
              name: 'pointCost',
              alias: 'Custo do Ponto',
              fieldtype: '918NR',
              required: false,
              order: NumberInt('6'),
              editmode: '919SL',
              insertmode: '919LE'
            },
            {
              name: 'accountingConverterId',
              alias: 'ID Conversor Contábil',
              fieldtype: '918TX',
              required: false,
              order: NumberInt('7'),
              editmode: '919SL',
              insertmode: '919NE',
              length: NumberInt('50')
            }
          ]
        }
      ]
    },
    actions: [
      {
        customHandler: 'CREATE_CAMPAIGN_PROGRAM',
        action: 'INSERT',
        labels: [
          {
            label: 'Inserir',
            language: '916PT-BR'
          }
        ],
        formFields: [
          {
            name: 'code',
            alias: 'Código',
            fieldtype: '918TX',
            required: true,
            primary: true,
            order: NumberInt('1'),
            tabs: [
              'general'
            ],
            editmode: '919LE',
            insertmode: '919LE',
            length: NumberInt('50')
          },
          {
            name: 'name',
            alias: 'Nome do Programa',
            fieldtype: '918TX',
            required: true,
            primary: false,
            order: NumberInt('2'),
            tabs: [
              'general'
            ],
            editmode: '919LE',
            insertmode: '919LE',
            length: NumberInt('100')
          },
          {
            name: 'active',
            alias: 'Ativo',
            fieldtype: '918CKB',
            required: false,
            primary: false,
            order: NumberInt('3'),
            tabs: [
              'general'
            ],
            editmode: '919LE',
            insertmode: '919LE'
          },
          {
            name: 'websiteAlias',
            alias: 'Website Alias',
            fieldtype: '918TX',
            required: true,
            primary: false,
            order: NumberInt('5'),
            tabs: [
              'general'
            ],
            editmode: '919LE',
            insertmode: '919LE',
            length: NumberInt('50')
          },
          {
            name: 'regulament',
            alias: 'Texto complementar para o regulamento',
            fieldtype: '918TA',
            required: false,
            primary: false,
            order: NumberInt('6'),
            tabs: [
              'general'
            ],
            editmode: '919LE',
            insertmode: '919LE'
          },
          {
            name: 'termMembership',
            alias: 'Texto complementar para o termo de adesão da plataforma',
            fieldtype: '918TA',
            required: false,
            primary: false,
            tabs: [
              'general'
            ],
            order: NumberInt('7'),
            editmode: '919LE',
            insertmode: '919LE'
          },
          {
            name: 'startDate',
            alias: 'Data Inicial',
            fieldtype: '918DT',
            required: true,
            primary: false,
            tabs: [
              'general'
            ],
            order: NumberInt('8'),
            editmode: '919LE',
            insertmode: '919LE'
          },
          {
            name: 'endDate',
            alias: 'Data Final',
            fieldtype: '918DT',
            required: true,
            primary: false,
            tabs: [
              'general'
            ],
            order: NumberInt('9'),
            editmode: '919LE',
            insertmode: '919LE'
          },
          {
            name: 'allowTargeting',
            alias: 'Permitir segmentação',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            order: NumberInt('10'),
            tabs: [
              'segmentacao'
            ],
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'enabled',
                alias: 'Ativar?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('1')
              }
            ]
          },
          {
            name: 'allowChallenges',
            alias: 'Permitir desafios',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            tabs: [
              'challenge'
            ],
            order: NumberInt('11'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'enabled',
                alias: 'Ativar?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('1')
              }
            ]
          },
          {
            name: 'allowExternalRegistration',
            alias: 'Permitir cadastro externo >>',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            tabs: [
              'general'
            ],
            order: NumberInt('14'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'enabled',
                alias: 'Ativar?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('1')
              },
              {
                name: 'requirePreApprobation',
                alias: 'Requer pré-aprovação?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('2')
              }
            ]
          },
          {
            name: 'preLoggedRegistration',
            alias: 'Permite cadastro via login externo?',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            tabs: [
              'general'
            ],
            order: NumberInt('15'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'enabledPreLoggedRegistration',
                alias: 'Ativar?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('1')
              },
              {
                name: 'requirePreApprobation',
                alias: 'Requer pré-aprovação?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('2')
              }
            ]
          },
          {
            name: 'preRegistration',
            alias: 'Habilitar Pré-cadastro?',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            tabs: [
              'general'
            ],
            order: NumberInt('15'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'enabledpreRegistration',
                alias: 'Ativar?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('1')
              },
              {
                name: 'participantCreateAccessInfo',
                alias: ' Pré-cadastro via link (email e/ou sms) cadastrado?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('2'),
                dependsFrom: {
                  field: 'enabledpreRegistration',
                  value: 'true'
                }
              },
              {
                name: 'accessInfoCommunicationChannel',
                alias: 'Canal de comunicação',
                fieldtype: '918OBJ',
                required: false,
                order: NumberInt('3'),
                subFields: [
                  {
                    name: 'email',
                    alias: 'E-mail',
                    fieldtype: '918CKB',
                    required: false
                  },
                  {
                    name: 'sms',
                    alias: 'SMS',
                    fieldtype: '918CKB',
                    required: false
                  }
                ],
                dependsFrom: {
                  field: 'participantCreateAccessInfo',
                  value: 'true'
                }
              },
              {
                name: 'accessKeys',
                alias: 'Chaves de acesso',
                fieldtype: '918ARR_OBJ',
                required: false,
                order: NumberInt('4'),
                subFields: [
                  {
                    name: 'name',
                    alias: 'Nome',
                    fieldtype: '918TX',
                    required: false
                  },
                  {
                    name: 'label',
                    alias: 'Rótulo',
                    fieldtype: '918TX',
                    required: false
                  },
                  {
                    name: 'mask',
                    alias: 'Máscara',
                    fieldtype: '918TX',
                    required: false
                  }
                ],
                dependsFrom: {
                  field: 'participantCreateAccessInfo',
                  value: 'false'
                }
              }
            ]
          },
          {
            name: 'segmentations',
            alias: 'Segmentações',
            fieldtype: '918ARR_OBJ',
            required: false,
            primary: false,
            order: NumberInt('12'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'categoryName',
                alias: 'Nome da Categoria',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('1'),
                length: NumberInt('100')
              },
              {
                name: 'code',
                alias: 'Código',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('2'),
                length: NumberInt('50')
              },
              {
                name: 'field',
                alias: 'Campo',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('3'),
                length: NumberInt('100')
              },
              {
                name: 'typeOfAssessment',
                alias: 'Tipo de Avaliação',
                fieldtype: '918LKB',
                required: false,
                order: NumberInt('4'),
                list: [
                  {
                    id: 'internal',
                    description: 'Interno (internal)'
                  },
                  {
                    id: 'external',
                    description: 'Externo (external)'
                  }
                ]
              },
              {
                name: 'subcategories',
                alias: 'Subcategorias',
                fieldtype: '918ARR_OBJ',
                required: false,
                order: NumberInt('5'),
                subFields: [
                  {
                    name: 'code',
                    alias: 'Código',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('1'),
                    length: NumberInt('50')
                  },
                  {
                    name: 'name',
                    alias: 'Nome',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('2'),
                    length: NumberInt('100')
                  },
                  {
                    name: 'order',
                    alias: 'Ordem',
                    fieldtype: '918NR',
                    required: false,
                    order: NumberInt('3')
                  },
                  {
                    name: 'benefits',
                    alias: 'Benefícios',
                    fieldtype: '918ARR_OBJ',
                    required: false,
                    order: NumberInt('4'),
                    subFields: [
                      {
                        name: 'type',
                        alias: 'Tipo de Benefício',
                        fieldtype: '918LKB',
                        required: false,
                        order: NumberInt('1'),
                        list: [
                          {
                            id: 'external',
                            description: 'Externo (external)'
                          },
                          {
                            id: 'loyalty',
                            description: 'Loyalty'
                          },
                          {
                            id: 'rewardhub',
                            description: 'Reward Hub'
                          }
                        ]
                      },
                      {
                        name: 'name',
                        alias: 'Nome',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('2'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'value',
                        alias: 'Valor',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('3'),
                        length: NumberInt('255')
                      },
                      {
                        name: 'loyaltyMultiplierCount',
                        alias: 'Multiplicador de Pontos',
                        fieldtype: '918NR',
                        required: false,
                        order: NumberInt('4')
                      }
                    ]
                  },
                  {
                    name: 'rules',
                    alias: 'Regras',
                    fieldtype: '918ARR_OBJ',
                    required: false,
                    order: NumberInt('5'),
                    subFields: [
                      {
                        name: 'name',
                        alias: 'Nome da Regra',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('1'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'label',
                        alias: 'Rótulo',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('2'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'successLabel',
                        alias: 'Rótulo de Sucesso',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('3'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'failLabel',
                        alias: 'Rótulo de Falha',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('4'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'comparator',
                        alias: 'Comparador',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('5'),
                        length: NumberInt('20')
                      },
                      {
                        name: 'value',
                        alias: 'Valor',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('6'),
                        length: NumberInt('255')
                      },
                      {
                        name: 'equivalentPercentage',
                        alias: 'Percentual Equivalente',
                        fieldtype: '918NR',
                        required: false,
                        order: NumberInt('7')
                      }
                    ]
                  }
                ]
              }
            ],
            tabs: [
              'segmentacao'
            ],
            dependsFrom: {
              field: 'allowTargeting.enabledAllowTargeting',
              value: 'true'
            }
          },
          {
            name: 'challenges',
            alias: 'Desafios',
            fieldtype: '918ARR_OBJ',
            required: false,
            primary: false,
            order: NumberInt('13'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'code',
                alias: 'Código',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('1'),
                length: NumberInt('50')
              },
              {
                name: 'name',
                alias: 'Nome do Desafio',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('2'),
                length: NumberInt('100')
              },
              {
                name: 'description',
                alias: 'Descrição',
                fieldtype: '918TA',
                required: false,
                order: NumberInt('3')
              },
              {
                name: 'mandatoryParticipate',
                alias: 'Participação Obrigatória?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('4')
              },
              {
                name: 'startDate',
                alias: 'Data Inicial',
                fieldtype: '918DT',
                required: false,
                order: NumberInt('5')
              },
              {
                name: 'endDate',
                alias: 'Data Final',
                fieldtype: '918DT',
                required: false,
                order: NumberInt('6')
              },
              {
                name: 'objectives',
                alias: 'Objetivos',
                fieldtype: '918ARR_OBJ',
                required: false,
                order: NumberInt('7'),
                subFields: [
                  {
                    name: 'code',
                    alias: 'Código',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('1'),
                    length: NumberInt('50')
                  },
                  {
                    name: 'title',
                    alias: 'Título',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('2'),
                    length: NumberInt('100')
                  },
                  {
                    name: 'description',
                    alias: 'Descrição',
                    fieldtype: '918TA',
                    required: false,
                    order: NumberInt('3')
                  },
                  {
                    name: 'order',
                    alias: 'Ordem',
                    fieldtype: '918NR',
                    required: false,
                    order: NumberInt('4')
                  },
                  {
                    name: 'prize',
                    alias: 'Prêmio',
                    fieldtype: '918OBJ',
                    required: false,
                    order: NumberInt('5'),
                    subFields: [
                      {
                        name: 'type',
                        alias: 'Tipo de Prêmio',
                        fieldtype: '918LKB',
                        required: false,
                        order: NumberInt('1'),
                        list: [
                          {
                            id: 'external',
                            description: 'Externo (external)'
                          },
                          {
                            id: 'loyalty',
                            description: 'Loyalty'
                          },
                          {
                            id: 'rewardhub',
                            description: 'Reward Hub'
                          }
                        ]
                      },
                      {
                        name: 'name',
                        alias: 'Nome',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('2'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'value',
                        alias: 'Valor',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('3'),
                        length: NumberInt('255')
                      }
                    ]
                  },
                  {
                    name: 'requirements',
                    alias: 'Requisitos',
                    fieldtype: '918ARR_OBJ',
                    required: false,
                    order: NumberInt('6'),
                    subFields: [
                      {
                        name: 'field',
                        alias: 'Campo',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('1'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'comparator',
                        alias: 'Comparador',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('2'),
                        length: NumberInt('20')
                      },
                      {
                        name: 'value',
                        alias: 'Valor',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('3'),
                        length: NumberInt('255')
                      },
                      {
                        name: 'equivalentPercentage',
                        alias: 'Percentual Equivalente',
                        fieldtype: '918NR',
                        required: false,
                        order: NumberInt('4')
                      },
                      {
                        name: 'successLabel',
                        alias: 'Rótulo de Sucesso',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('5'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'failLabel',
                        alias: 'Rótulo de Falha',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('6'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'label',
                        alias: 'Rótulo (Número)',
                        fieldtype: '918NR',
                        required: false,
                        order: NumberInt('7')
                      }
                    ]
                  }
                ]
              },
              {
                name: 'elegibilityCriterias',
                alias: 'Critérios de Elegibilidade',
                fieldtype: '918ARR_OBJ',
                required: false,
                order: NumberInt('8'),
                subFields: [
                  {
                    name: 'type',
                    alias: 'Tipo',
                    fieldtype: '918LKB',
                    required: false,
                    order: NumberInt('1'),
                    list: [
                      {
                        id: 'external',
                        description: 'Externo (external)'
                      },
                      {
                        id: 'internal',
                        description: 'Interno (internal)'
                      }
                    ]
                  },
                  {
                    name: 'field',
                    alias: 'Campo',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('2'),
                    length: NumberInt('100')
                  },
                  {
                    name: 'comparator',
                    alias: 'Comparador',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('3'),
                    length: NumberInt('20')
                  },
                  {
                    name: 'value',
                    alias: 'Valor',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('4'),
                    length: NumberInt('255')
                  },
                  {
                    name: 'labelValue',
                    alias: 'Rótulo do Valor',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('5'),
                    length: NumberInt('100')
                  },
                  {
                    name: 'labelField',
                    alias: 'Rótulo do Campo',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('6'),
                    length: NumberInt('100')
                  }
                ]
              }
            ],
            tabs: [
              'challenge'
            ],
            dependsFrom: {
              field: 'allowChallenges.enabled',
              value: 'true'
            }
          },
          {
            name: 'registrationFields',
            alias: 'Campos de Cadastro',
            fieldtype: '918ARR_OBJ',
            required: false,
            primary: false,
            order: NumberInt('16'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'type',
                alias: 'Tipo',
                fieldtype: '918LKB',
                required: false,
                order: NumberInt('1'),
                list: [
                  {
                    id: 'Customizado',
                    description: 'Customizado'
                  },
                  {
                    id: 'Propriedade',
                    description: 'Propriedade'
                  }
                ]
              },
              {
                name: 'label',
                alias: 'Rótulo',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('2'),
                length: NumberInt('100')
              },
              {
                name: 'name',
                alias: 'Nome do Campo',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('3'),
                length: NumberInt('50')
              },
              {
                name: 'mask',
                alias: 'Máscara',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('4'),
                length: NumberInt('50')
              }
            ],
            tabs: [
              'general'
            ]
          },
          {
            name: 'sectionVisibility',
            alias: 'Visibilidade das Seções',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            order: NumberInt('19'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'campaignActive',
                alias: 'Campanha Ativa',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('1'),
                value: true,
                defaultValue: true,
                list: [
                  {
                    id: true,
                    description: 'checked'
                  },
                  {
                    id: false,
                    description: 'unchecked'
                  }
                ]
              },
              {
                name: 'howToParticipate',
                alias: 'Como Participar',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('2'),
                value: true,
                defaultValue: true,
                list: [
                  {
                    id: true,
                    description: 'checked'
                  },
                  {
                    id: false,
                    description: 'unchecked'
                  }
                ]
              },
              {
                name: 'regulation',
                alias: 'Regulamento',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('3'),
                value: true,
                defaultValue: true,
                list: [
                  {
                    id: true,
                    description: 'checked'
                  },
                  {
                    id: false,
                    description: 'unchecked'
                  }
                ]
              },
              {
                name: 'pointsReport',
                alias: 'Extrato de Pontos',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('4'),
                value: true,
                defaultValue: true,
                list: [
                  {
                    id: true,
                    description: 'checked'
                  },
                  {
                    id: false,
                    description: 'unchecked'
                  }
                ]
              },
              {
                name: 'ranking',
                alias: 'Ranking',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('5'),
                value: true,
                defaultValue: true,
                list: [
                  {
                    id: true,
                    description: 'checked'
                  },
                  {
                    id: false,
                    description: 'unchecked'
                  }
                ]
              },
              {
                name: 'segmentation',
                alias: 'Segmentação',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('6'),
                value: true,
                defaultValue: true,
                list: [
                  {
                    id: true,
                    description: 'checked'
                  },
                  {
                    id: false,
                    description: 'unchecked'
                  }
                ]
              }
            ],
            tabs: [
              'general'
            ]
          },
          {
            name: 'talkToUs',
            alias: 'Fale Conosco',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            order: NumberInt('20'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'status',
                alias: 'Ativar Fale Conosco?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('1')
              },
              {
                name: 'sendMail',
                alias: 'Enviar E-mail?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('2'),
                dependsFrom: {
                  field: 'status',
                  value: 'true'
                }
              },
              {
                name: 'phoneContact',
                alias: 'Telefone de Contato',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('3'),
                length: NumberInt('50'),
                dependsFrom: {
                  field: 'status',
                  value: 'true'
                }
              },
              {
                name: 'contactMail',
                alias: 'E-mails de Contato',
                fieldtype: '918ARR_OBJ',
                required: false,
                order: NumberInt('4'),
                dependsFrom: {
                  field: 'status',
                  value: 'true'
                },
                subFields: [
                  {
                    name: 'email',
                    alias: 'E-mail',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('1'),
                    length: NumberInt('100')
                  }
                ]
              }
            ],
            tabs: [
              'talkToUs'
            ]
          },
          {
            name: 'loginSocial',
            alias: 'Login Social',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            order: NumberInt('21'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'msal',
                alias: 'Microsoft (MSAL)',
                fieldtype: '918OBJ',
                required: false,
                order: NumberInt('1'),
                subFields: [
                  {
                    name: 'enabled',
                    alias: 'Ativar Microsoft (MSAL)?',
                    fieldtype: '918CKB',
                    required: false,
                    order: NumberInt('1')
                  },
                  {
                    name: 'clientId',
                    alias: 'Client ID',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('2'),
                    length: NumberInt('150'),
                    dependsFrom: {
                      field: 'enabled',
                      value: 'true'
                    }
                  },
                  {
                    name: 'clientSecret',
                    alias: 'Client Secret',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('3'),
                    length: NumberInt('255'),
                    dependsFrom: {
                      field: 'enabled',
                      value: 'true'
                    }
                  },
                  {
                    name: 'tenantId',
                    alias: 'Tenant ID',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('4'),
                    length: NumberInt('150'),
                    dependsFrom: {
                      field: 'enabled',
                      value: 'true'
                    }
                  },
                  {
                    name: 'redirectUri',
                    alias: 'Redirect URI',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('5'),
                    length: NumberInt('255'),
                    dependsFrom: {
                      field: 'enabled',
                      value: 'true'
                    }
                  }
                ]
              }
            ],
            tabs: [
              'loginSocial'
            ]
          },
          {
            name: 'loyalty',
            alias: 'Dados Loyalty',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            order: NumberInt('22'),
            tabs: [
              'general'
            ],
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'pointCost',
                alias: 'Custo do Ponto',
                fieldtype: '918NR',
                required: false,
                order: NumberInt('1'),
                editmode: '919LE',
                insertmode: '919LE'
              }
            ]
          }
        ],
        preValidations: [],
        actions: [
          {
            type: 'INSERT',
            sqlInstruction: {
              tableName: 'programs',
              tableJoins: [],
              fields: [
                {
                  name: 'code',
                  fieldtype: '918TX',
                  required: true,
                  primary: true
                },
                {
                  name: 'name',
                  fieldtype: '918TX',
                  required: true,
                  primary: false
                },
                {
                  name: 'active',
                  fieldtype: '918CKB',
                  required: false,
                  primary: false
                },
                {
                  name: 'company',
                  fieldtype: '918TX',
                  required: false,
                  primary: false
                },
                {
                  name: 'websiteAlias',
                  fieldtype: '918TX',
                  required: true,
                  primary: false
                },
                {
                  name: 'regulament',
                  fieldtype: '918TA',
                  required: false,
                  primary: false
                },
                {
                  name: 'termMembership',
                  fieldtype: '918TA',
                  required: false,
                  primary: false
                },
                {
                  name: 'startDate',
                  fieldtype: '918DT',
                  required: false,
                  primary: false
                },
                {
                  name: 'endDate',
                  fieldtype: '918DT',
                  required: false,
                  primary: false
                },
                {
                  name: 'allowTargeting',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'enabled',
                      fieldtype: '918CKB',
                      required: false
                    }
                  ]
                },
                {
                  name: 'allowChallenges',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'enabled',
                      fieldtype: '918CKB',
                      required: false
                    }
                  ]
                },
                {
                  name: 'allowExternalRegistration',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'enabled',
                      fieldtype: '918CKB',
                      required: false
                    },
                    {
                      name: 'requirePreApprobation',
                      fieldtype: '918CKB',
                      required: false
                    }
                  ]
                },
                {
                  name: 'preLoggedRegistration',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'enabled',
                      fieldtype: '918CKB',
                      required: false
                    },
                    {
                      name: 'requirePreApprobation',
                      fieldtype: '918CKB',
                      required: false
                    }
                  ]
                },
                {
                  name: 'preRegistration',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'enabled',
                      fieldtype: '918CKB',
                      required: false
                    },
                    {
                      name: 'participantCreateAccessInfo',
                      fieldtype: '918CKB',
                      required: false
                    },
                    {
                      name: 'accessInfoCommunicationChannel',
                      fieldtype: '918OBJ',
                      required: false,
                      subFields: [
                        {
                          name: 'email',
                          fieldtype: '918CKB',
                          required: false
                        },
                        {
                          name: 'sms',
                          fieldtype: '918CKB',
                          required: false
                        }
                      ]
                    },
                    {
                      name: 'accessKeys',
                      fieldtype: '918ARR_OBJ',
                      required: false,
                      subFields: [
                        {
                          name: 'name',
                          fieldtype: '918TX',
                          required: false
                        },
                        {
                          name: 'label',
                          fieldtype: '918TX',
                          required: false
                        },
                        {
                          name: 'mask',
                          fieldtype: '918TX',
                          required: false
                        }
                      ]
                    }
                  ]
                },
                {
                  name: 'segmentations',
                  fieldtype: '918ARR_OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'categoryName',
                      fieldtype: '918TX',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'code',
                      fieldtype: '918TX',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'field',
                      fieldtype: '918TX',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'typeOfAssessment',
                      fieldtype: '918LKB',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'subcategories',
                      fieldtype: '918ARR_OBJ',
                      required: false,
                      primary: false,
                      subFields: [
                        {
                          name: 'code',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'name',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'order',
                          fieldtype: '918NR',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'benefits',
                          fieldtype: '918ARR_OBJ',
                          required: false,
                          primary: false,
                          subFields: [
                            {
                              name: 'type',
                              fieldtype: '918LKB',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'name',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'value',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'loyaltyMultiplierCount',
                              fieldtype: '918NR',
                              required: false,
                              primary: false
                            }
                          ]
                        },
                        {
                          name: 'rules',
                          fieldtype: '918ARR_OBJ',
                          required: false,
                          primary: false,
                          subFields: [
                            {
                              name: 'name',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'label',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'successLabel',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'failLabel',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'comparator',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'value',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'equivalentPercentage',
                              fieldtype: '918NR',
                              required: false,
                              primary: false
                            }
                          ]
                        }
                      ]
                    }
                  ]
                },
                {
                  name: 'challenges',
                  fieldtype: '918ARR_OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'code',
                      fieldtype: '918TX',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'name',
                      fieldtype: '918TX',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'description',
                      fieldtype: '918TA',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'mandatoryParticipate',
                      fieldtype: '918CKB',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'startDate',
                      fieldtype: '918DT',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'endDate',
                      fieldtype: '918DT',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'objectives',
                      fieldtype: '918ARR_OBJ',
                      required: false,
                      primary: false,
                      subFields: [
                        {
                          name: 'code',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'title',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'description',
                          fieldtype: '918TA',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'order',
                          fieldtype: '918NR',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'prize',
                          fieldtype: '918OBJ',
                          required: false,
                          primary: false,
                          subFields: [
                            {
                              name: 'type',
                              fieldtype: '918LKB',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'name',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'value',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            }
                          ]
                        },
                        {
                          name: 'requirements',
                          fieldtype: '918ARR_OBJ',
                          required: false,
                          primary: false,
                          subFields: [
                            {
                              name: 'field',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'comparator',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'value',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'equivalentPercentage',
                              fieldtype: '918NR',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'successLabel',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'failLabel',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'label',
                              fieldtype: '918NR',
                              required: false,
                              primary: false
                            }
                          ]
                        }
                      ]
                    },
                    {
                      name: 'elegibilityCriterias',
                      fieldtype: '918ARR_OBJ',
                      required: false,
                      primary: false,
                      subFields: [
                        {
                          name: 'type',
                          fieldtype: '918LKB',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'field',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'comparator',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'value',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'labelValue',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'labelField',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        }
                      ]
                    }
                  ]
                },
                {
                  name: 'registrationFields',
                  fieldtype: '918ARR_OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'type',
                      fieldtype: '918LKB',
                      required: false,
                      primary: false,
                      list: [
                        {
                          id: 'Customizado',
                          description: 'Customizado'
                        },
                        {
                          id: 'Propriedade',
                          description: 'Propriedade'
                        }
                      ]
                    },
                    {
                      name: 'label',
                      fieldtype: '918TX',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'name',
                      fieldtype: '918TX',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'mask',
                      fieldtype: '918TX',
                      required: false,
                      primary: false
                    }
                  ]
                },
                {
                  name: 'sectionVisibility',
                  alias: 'Visibilidade das Seções',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  order: NumberInt('19'),
                  editmode: '919LE',
                  insertmode: '919LE',
                  subFields: [
                    {
                      name: 'campaignActive',
                      alias: 'Campanha Ativa',
                      fieldtype: '918CKB',
                      required: false,
                      order: NumberInt('1'),
                      value: true,
                      defaultValue: true,
                      list: [
                        {
                          id: true,
                          description: 'checked'
                        },
                        {
                          id: false,
                          description: 'unchecked'
                        }
                      ]
                    },
                    {
                      name: 'howToParticipate',
                      alias: 'Como Participar',
                      fieldtype: '918CKB',
                      required: false,
                      order: NumberInt('2'),
                      value: true,
                      defaultValue: true,
                      list: [
                        {
                          id: true,
                          description: 'checked'
                        },
                        {
                          id: false,
                          description: 'unchecked'
                        }
                      ]
                    },
                    {
                      name: 'regulation',
                      alias: 'Regulamento',
                      fieldtype: '918CKB',
                      required: false,
                      order: NumberInt('3'),
                      value: true,
                      defaultValue: true,
                      list: [
                        {
                          id: true,
                          description: 'checked'
                        },
                        {
                          id: false,
                          description: 'unchecked'
                        }
                      ]
                    },
                    {
                      name: 'pointsReport',
                      alias: 'Extrato de Pontos',
                      fieldtype: '918CKB',
                      required: false,
                      order: NumberInt('4'),
                      value: true,
                      defaultValue: true,
                      list: [
                        {
                          id: true,
                          description: 'checked'
                        },
                        {
                          id: false,
                          description: 'unchecked'
                        }
                      ]
                    },
                    {
                      name: 'ranking',
                      alias: 'Ranking',
                      fieldtype: '918CKB',
                      required: false,
                      order: NumberInt('5'),
                      value: true,
                      defaultValue: true,
                      list: [
                        {
                          id: true,
                          description: 'checked'
                        },
                        {
                          id: false,
                          description: 'unchecked'
                        }
                      ]
                    },
                    {
                      name: 'segmentation',
                      alias: 'Segmentação',
                      fieldtype: '918CKB',
                      required: false,
                      order: NumberInt('6'),
                      value: true,
                      defaultValue: true,
                      list: [
                        {
                          id: true,
                          description: 'checked'
                        },
                        {
                          id: false,
                          description: 'unchecked'
                        }
                      ]
                    }
                  ]
                },
                {
                  name: 'talkToUs',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'status',
                      fieldtype: '918CKB',
                      required: false
                    },
                    {
                      name: 'contactMail',
                      fieldtype: '918ARR_OBJ',
                      required: false,
                      subFields: [
                        {
                          name: 'email',
                          fieldtype: '918TX',
                          required: false
                        }
                      ]
                    },
                    {
                      name: 'sendMail',
                      fieldtype: '918CKB',
                      required: false
                    },
                    {
                      name: 'phoneContact',
                      fieldtype: '918TX',
                      required: false
                    }
                  ]
                },
                {
                  name: 'loginSocial',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'msal',
                      fieldtype: '918OBJ',
                      required: false,
                      subFields: [
                        {
                          name: 'enabled',
                          fieldtype: '918CKB',
                          required: false
                        },
                        {
                          name: 'clientId',
                          fieldtype: '918TX',
                          required: false
                        },
                        {
                          name: 'clientSecret',
                          fieldtype: '918TX',
                          required: false
                        },
                        {
                          name: 'tenantId',
                          fieldtype: '918TX',
                          required: false
                        },
                        {
                          name: 'redirectUri',
                          fieldtype: '918TX',
                          required: false
                        }
                      ]
                    }
                  ]
                },
                {
                  name: 'loyalty',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'pointCost',
                      fieldtype: '918NR',
                      required: false,
                      primary: false
                    }
                  ]
                }
              ]
            },
            fieldGroups: []
          }
        ],
        fieldGroups: [],
        tabs: [
          {
            code: 'general',
            labels: [
              {
                label: 'Geral',
                language: '916PT-BR'
              }
            ]
          },
          {
            code: 'segmentacao',
            labels: [
              {
                label: 'Segmentação',
                language: '916PT-BR'
              }
            ]
          },
          {
            code: 'challenge',
            labels: [
              {
                label: 'Desafios',
                language: '916PT-BR'
              }
            ]
          },
          {
            code: 'talkToUs',
            labels: [
              {
                label: 'Fale Conosco',
                language: '916PT-BR'
              }
            ]
          },
          {
            code: 'loginSocial',
            labels: [
              {
                label: 'Login Social',
                language: '916PT-BR'
              }
            ]
          }
        ],
        payload: {
          onError: {
            message: 'Erro ao cadastrar programa',
            fields: []
          },
          onSuccess: {
            message: 'Programa cadastrado com sucesso!',
            fields: []
          }
        }
      },
      {
        action: 'UPDATE',
        labels: [
          {
            label: 'Editar',
            language: '916PT-BR'
          }
        ],
        formFields: [
          {
            name: 'code',
            alias: 'Código',
            fieldtype: '918TX',
            required: true,
            primary: true,
            order: NumberInt('1'),
            tabs: [
              'general'
            ],
            editmode: '919SL',
            insertmode: '919SL',
            length: NumberInt('50')
          },
          {
            name: 'name',
            alias: 'Nome do Programa',
            fieldtype: '918TX',
            required: true,
            primary: false,
            order: NumberInt('2'),
            tabs: [
              'general'
            ],
            editmode: '919LE',
            insertmode: '919LE',
            length: NumberInt('100')
          },
          {
            name: 'active',
            alias: 'Ativo',
            fieldtype: '918CKB',
            required: false,
            primary: false,
            order: NumberInt('3'),
            tabs: [
              'general'
            ],
            editmode: '919LE',
            insertmode: '919LE'
          },
          {
            name: 'websiteAlias',
            alias: 'Website Alias',
            fieldtype: '918TX',
            required: true,
            primary: false,
            order: NumberInt('5'),
            tabs: [
              'general'
            ],
            editmode: '919SL',
            insertmode: '919SL',
            length: NumberInt('50')
          },
          {
            name: 'regulament',
            alias: 'Regulamento',
            fieldtype: '918TA',
            required: false,
            primary: false,
            order: NumberInt('6'),
            tabs: [
              'general'
            ],
            editmode: '919LE',
            insertmode: '919LE'
          },
          {
            name: 'termMembership',
            alias: 'Termo de Adesão',
            fieldtype: '918TA',
            required: false,
            primary: false,
            order: NumberInt('7'),
            tabs: [
              'general'
            ],
            editmode: '919LE',
            insertmode: '919LE'
          },
          {
            name: 'startDate',
            alias: 'Data Inicial',
            fieldtype: '918DT',
            required: false,
            primary: false,
            order: NumberInt('8'),
            tabs: [
              'general'
            ],
            editmode: '919LE',
            insertmode: '919LE'
          },
          {
            name: 'endDate',
            alias: 'Data Final',
            fieldtype: '918DT',
            required: false,
            primary: false,
            order: NumberInt('9'),
            tabs: [
              'general'
            ],
            editmode: '919LE',
            insertmode: '919LE'
          },
          {
            name: 'allowTargeting',
            alias: 'Permitir segmentação',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            order: NumberInt('10'),
            tabs: [
              'segmentacao'
            ],
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'enabled',
                alias: 'Ativar?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('1')
              }
            ]
          },
          {
            name: 'allowChallenges',
            alias: 'Permitir desafios',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            order: NumberInt('11'),
            tabs: [
              'challenge'
            ],
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'enabled',
                alias: 'Ativar?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('1')
              }
            ]
          },
          {
            name: 'allowExternalRegistration',
            alias: 'Permitir cadastro externo',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            order: NumberInt('14'),
            tabs: [
              'general'
            ],
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'enabledAllowExternalRegistration',
                alias: 'Ativar?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('1')
              },
              {
                name: 'requirePreApprobation',
                alias: 'Requer pré-aprovação?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('2')
              }
            ]
          },
          {
            name: 'preLoggedRegistration',
            alias: 'Cadastro Pré-Logado',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            tabs: [
              'general'
            ],
            order: NumberInt('15'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'enabled',
                alias: 'Ativar?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('1')
              },
              {
                name: 'requirePreApprobation',
                alias: 'Requer pré-aprovação?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('2')
              }
            ]
          },
          {
            name: 'preRegistration',
            alias: 'Pré-Cadastro',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            tabs: [
              'general'
            ],
            order: NumberInt('15'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'enabledPreRegistration',
                alias: 'Ativar?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('1')
              },
              {
                name: 'participantCreateAccessInfo',
                alias: 'Participante cria info de acesso?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('2'),
                dependsFrom: {
                  field: 'enabledPreRegistration',
                  value: 'true'
                }
              },
              {
                name: 'accessInfoCommunicationChannel',
                alias: 'Canal de comunicação',
                fieldtype: '918OBJ',
                required: false,
                order: NumberInt('3'),
                subFields: [
                  {
                    name: 'email',
                    alias: 'E-mail',
                    fieldtype: '918CKB',
                    required: false
                  },
                  {
                    name: 'sms',
                    alias: 'SMS',
                    fieldtype: '918CKB',
                    required: false
                  }
                ],
                dependsFrom: {
                  field: 'participantCreateAccessInfo',
                  value: 'true'
                }
              },
              {
                name: 'accessKeys',
                alias: 'Chaves de acesso',
                fieldtype: '918ARR_OBJ',
                required: false,
                order: NumberInt('4'),
                subFields: [
                  {
                    name: 'name',
                    alias: 'Nome',
                    fieldtype: '918TX',
                    required: false
                  },
                  {
                    name: 'label',
                    alias: 'Rótulo',
                    fieldtype: '918TX',
                    required: false
                  },
                  {
                    name: 'mask',
                    alias: 'Máscara',
                    fieldtype: '918TX',
                    required: false
                  }
                ],
                dependsFrom: {
                  field: 'participantCreateAccessInfo',
                  value: 'false'
                }
              }
            ]
          },
          {
            name: 'segmentations',
            alias: 'Segmentações',
            fieldtype: '918ARR_OBJ',
            required: false,
            primary: false,
            order: NumberInt('12'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'categoryName',
                alias: 'Nome da Categoria',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('1'),
                length: NumberInt('100')
              },
              {
                name: 'code',
                alias: 'Código',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('2'),
                length: NumberInt('50')
              },
              {
                name: 'field',
                alias: 'Campo',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('3'),
                length: NumberInt('100')
              },
              {
                name: 'typeOfAssessment',
                alias: 'Tipo de Avaliação',
                fieldtype: '918LKB',
                required: false,
                order: NumberInt('4'),
                list: [
                  {
                    id: 'internal',
                    description: 'Interno (internal)'
                  },
                  {
                    id: 'external',
                    description: 'Externo (external)'
                  }
                ]
              },
              {
                name: 'subcategories',
                alias: 'Subcategorias',
                fieldtype: '918ARR_OBJ',
                required: false,
                order: NumberInt('5'),
                subFields: [
                  {
                    name: 'code',
                    alias: 'Código',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('1'),
                    length: NumberInt('50')
                  },
                  {
                    name: 'name',
                    alias: 'Nome',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('2'),
                    length: NumberInt('100')
                  },
                  {
                    name: 'order',
                    alias: 'Ordem',
                    fieldtype: '918NR',
                    required: false,
                    order: NumberInt('3')
                  },
                  {
                    name: 'benefits',
                    alias: 'Benefícios',
                    fieldtype: '918ARR_OBJ',
                    required: false,
                    order: NumberInt('4'),
                    subFields: [
                      {
                        name: 'type',
                        alias: 'Tipo de Benefício',
                        fieldtype: '918LKB',
                        required: false,
                        order: NumberInt('1'),
                        list: [
                          {
                            id: 'external',
                            description: 'Externo (external)'
                          },
                          {
                            id: 'loyalty',
                            description: 'Loyalty'
                          },
                          {
                            id: 'rewardhub',
                            description: 'Reward Hub'
                          }
                        ]
                      },
                      {
                        name: 'name',
                        alias: 'Nome',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('2'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'value',
                        alias: 'Valor',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('3'),
                        length: NumberInt('255')
                      },
                      {
                        name: 'loyaltyMultiplierCount',
                        alias: 'Multiplicador de Pontos',
                        fieldtype: '918NR',
                        required: false,
                        order: NumberInt('4')
                      }
                    ]
                  },
                  {
                    name: 'rules',
                    alias: 'Regras',
                    fieldtype: '918ARR_OBJ',
                    required: false,
                    order: NumberInt('5'),
                    subFields: [
                      {
                        name: 'name',
                        alias: 'Nome da Regra',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('1'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'label',
                        alias: 'Rótulo',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('2'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'successLabel',
                        alias: 'Rótulo de Sucesso',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('3'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'failLabel',
                        alias: 'Rótulo de Falha',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('4'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'comparator',
                        alias: 'Comparador',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('5'),
                        length: NumberInt('20')
                      },
                      {
                        name: 'value',
                        alias: 'Valor',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('6'),
                        length: NumberInt('255')
                      },
                      {
                        name: 'equivalentPercentage',
                        alias: 'Percentual Equivalente',
                        fieldtype: '918NR',
                        required: false,
                        order: NumberInt('7')
                      }
                    ]
                  }
                ]
              }
            ],
            tabs: [
              'segmentacao'
            ],
            dependsFrom: {
              field: 'allowTargeting.enabledAllowTargeting',
              value: 'true'
            }
          },
          {
            name: 'challenges',
            alias: 'Desafios',
            fieldtype: '918ARR_OBJ',
            required: false,
            primary: false,
            order: NumberInt('13'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'code',
                alias: 'Código',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('1'),
                length: NumberInt('50')
              },
              {
                name: 'name',
                alias: 'Nome do Desafio',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('2'),
                length: NumberInt('100')
              },
              {
                name: 'description',
                alias: 'Descrição',
                fieldtype: '918TA',
                required: false,
                order: NumberInt('3')
              },
              {
                name: 'mandatoryParticipate',
                alias: 'Participação Obrigatória?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('4')
              },
              {
                name: 'startDate',
                alias: 'Data Inicial',
                fieldtype: '918DT',
                required: false,
                order: NumberInt('5')
              },
              {
                name: 'endDate',
                alias: 'Data Final',
                fieldtype: '918DT',
                required: false,
                order: NumberInt('6')
              },
              {
                name: 'objectives',
                alias: 'Objetivos',
                fieldtype: '918ARR_OBJ',
                required: false,
                order: NumberInt('7'),
                subFields: [
                  {
                    name: 'code',
                    alias: 'Código',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('1'),
                    length: NumberInt('50')
                  },
                  {
                    name: 'title',
                    alias: 'Título',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('2'),
                    length: NumberInt('100')
                  },
                  {
                    name: 'description',
                    alias: 'Descrição',
                    fieldtype: '918TA',
                    required: false,
                    order: NumberInt('3')
                  },
                  {
                    name: 'order',
                    alias: 'Ordem',
                    fieldtype: '918NR',
                    required: false,
                    order: NumberInt('4')
                  },
                  {
                    name: 'prize',
                    alias: 'Prêmio',
                    fieldtype: '918OBJ',
                    required: false,
                    order: NumberInt('5'),
                    subFields: [
                      {
                        name: 'type',
                        alias: 'Tipo de Prêmio',
                        fieldtype: '918LKB',
                        required: false,
                        order: NumberInt('1'),
                        list: [
                          {
                            id: 'external',
                            description: 'Externo (external)'
                          },
                          {
                            id: 'loyalty',
                            description: 'Loyalty'
                          },
                          {
                            id: 'rewardhub',
                            description: 'Reward Hub'
                          }
                        ]
                      },
                      {
                        name: 'name',
                        alias: 'Nome',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('2'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'value',
                        alias: 'Valor',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('3'),
                        length: NumberInt('255')
                      }
                    ]
                  },
                  {
                    name: 'requirements',
                    alias: 'Requisitos',
                    fieldtype: '918ARR_OBJ',
                    required: false,
                    order: NumberInt('6'),
                    subFields: [
                      {
                        name: 'field',
                        alias: 'Campo',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('1'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'comparator',
                        alias: 'Comparador',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('2'),
                        length: NumberInt('20')
                      },
                      {
                        name: 'value',
                        alias: 'Valor',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('3'),
                        length: NumberInt('255')
                      },
                      {
                        name: 'equivalentPercentage',
                        alias: 'Percentual Equivalente',
                        fieldtype: '918NR',
                        required: false,
                        order: NumberInt('4')
                      },
                      {
                        name: 'successLabel',
                        alias: 'Rótulo de Sucesso',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('5'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'failLabel',
                        alias: 'Rótulo de Falha',
                        fieldtype: '918TX',
                        required: false,
                        order: NumberInt('6'),
                        length: NumberInt('100')
                      },
                      {
                        name: 'label',
                        alias: 'Rótulo (Número)',
                        fieldtype: '918NR',
                        required: false,
                        order: NumberInt('7')
                      }
                    ]
                  }
                ]
              },
              {
                name: 'elegibilityCriterias',
                alias: 'Critérios de Elegibilidade',
                fieldtype: '918ARR_OBJ',
                required: false,
                order: NumberInt('8'),
                subFields: [
                  {
                    name: 'type',
                    alias: 'Tipo',
                    fieldtype: '918LKB',
                    required: false,
                    order: NumberInt('1'),
                    list: [
                      {
                        id: 'external',
                        description: 'Externo (external)'
                      },
                      {
                        id: 'internal',
                        description: 'Interno (internal)'
                      }
                    ]
                  },
                  {
                    name: 'field',
                    alias: 'Campo',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('2'),
                    length: NumberInt('100')
                  },
                  {
                    name: 'comparator',
                    alias: 'Comparador',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('3'),
                    length: NumberInt('20')
                  },
                  {
                    name: 'value',
                    alias: 'Valor',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('4'),
                    length: NumberInt('255')
                  },
                  {
                    name: 'labelValue',
                    alias: 'Rótulo do Valor',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('5'),
                    length: NumberInt('100')
                  },
                  {
                    name: 'labelField',
                    alias: 'Rótulo do Campo',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('6'),
                    length: NumberInt('100')
                  }
                ]
              }
            ],
            tabs: [
              'challenge'
            ],
            dependsFrom: {
              field: 'allowChallenges.enabled',
              value: 'true'
            }
          },
          {
            name: 'registrationFields',
            alias: 'Campos de Cadastro',
            fieldtype: '918ARR_OBJ',
            required: false,
            primary: false,
            order: NumberInt('16'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'type',
                alias: 'Tipo',
                fieldtype: '918LKB',
                required: false,
                order: NumberInt('1'),
                list: [
                  {
                    id: 'Customizado',
                    description: 'Customizado'
                  },
                  {
                    id: 'Propriedade',
                    description: 'Propriedade'
                  }
                ]
              },
              {
                name: 'label',
                alias: 'Rótulo',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('2'),
                length: NumberInt('100')
              },
              {
                name: 'name',
                alias: 'Nome do Campo',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('3'),
                length: NumberInt('50')
              },
              {
                name: 'mask',
                alias: 'Máscara',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('4'),
                length: NumberInt('50')
              }
            ],
            tabs: [
              'general'
            ]
          },
          {
            name: 'sectionVisibility',
            alias: 'Visibilidade das Seções',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            order: NumberInt('19'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'campaignActive',
                alias: 'Campanha Ativa',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('1'),
                value: true,
                defaultValue: true,
                list: [
                  {
                    id: true,
                    description: 'checked'
                  },
                  {
                    id: false,
                    description: 'unchecked'
                  }
                ]
              },
              {
                name: 'howToParticipate',
                alias: 'Como Participar',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('2'),
                value: true,
                defaultValue: true,
                list: [
                  {
                    id: true,
                    description: 'checked'
                  },
                  {
                    id: false,
                    description: 'unchecked'
                  }
                ]
              },
              {
                name: 'regulation',
                alias: 'Regulamento',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('3'),
                value: true,
                defaultValue: true,
                list: [
                  {
                    id: true,
                    description: 'checked'
                  },
                  {
                    id: false,
                    description: 'unchecked'
                  }
                ]
              },
              {
                name: 'pointsReport',
                alias: 'Extrato de Pontos',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('4'),
                value: true,
                defaultValue: true,
                list: [
                  {
                    id: true,
                    description: 'checked'
                  },
                  {
                    id: false,
                    description: 'unchecked'
                  }
                ]
              },
              {
                name: 'ranking',
                alias: 'Ranking',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('5'),
                value: true,
                defaultValue: true,
                list: [
                  {
                    id: true,
                    description: 'checked'
                  },
                  {
                    id: false,
                    description: 'unchecked'
                  }
                ]
              },
              {
                name: 'segmentation',
                alias: 'Segmentação',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('6'),
                value: true,
                defaultValue: true,
                list: [
                  {
                    id: true,
                    description: 'checked'
                  },
                  {
                    id: false,
                    description: 'unchecked'
                  }
                ]
              }
            ],
            tabs: [
              'general'
            ]
          },
          {
            name: 'talkToUs',
            alias: 'Fale Conosco',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            order: NumberInt('20'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'status',
                alias: 'Ativar Fale Conosco?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('1')
              },
              {
                name: 'sendMail',
                alias: 'Enviar E-mail?',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('2'),
                dependsFrom: {
                  field: 'status',
                  value: 'true'
                }
              },
              {
                name: 'phoneContact',
                alias: 'Telefone de Contato',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('3'),
                length: NumberInt('50'),
                dependsFrom: {
                  field: 'status',
                  value: 'true'
                }
              },
              {
                name: 'contactMail',
                alias: 'E-mails de Contato',
                fieldtype: '918ARR_OBJ',
                required: false,
                order: NumberInt('4'),
                dependsFrom: {
                  field: 'status',
                  value: 'true'
                },
                subFields: [
                  {
                    name: 'email',
                    alias: 'E-mail',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('1'),
                    length: NumberInt('100')
                  }
                ]
              }
            ],
            tabs: [
              'talkToUs'
            ]
          },
          {
            name: 'loginSocial',
            alias: 'Login Social',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            order: NumberInt('21'),
            editmode: '919LE',
            insertmode: '919LE',
            subFields: [
              {
                name: 'msal',
                alias: 'Microsoft (MSAL)',
                fieldtype: '918OBJ',
                required: false,
                order: NumberInt('1'),
                subFields: [
                  {
                    name: 'enabled',
                    alias: 'Ativar Microsoft (MSAL)?',
                    fieldtype: '918CKB',
                    required: false,
                    order: NumberInt('1')
                  },
                  {
                    name: 'clientId',
                    alias: 'Client ID',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('2'),
                    length: NumberInt('150'),
                    dependsFrom: {
                      field: 'enabled',
                      value: 'true'
                    }
                  },
                  {
                    name: 'clientSecret',
                    alias: 'Client Secret',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('3'),
                    length: NumberInt('255'),
                    dependsFrom: {
                      field: 'enabled',
                      value: 'true'
                    }
                  },
                  {
                    name: 'tenantId',
                    alias: 'Tenant ID',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('4'),
                    length: NumberInt('150'),
                    dependsFrom: {
                      field: 'enabled',
                      value: 'true'
                    }
                  },
                  {
                    name: 'redirectUri',
                    alias: 'Redirect URI',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('5'),
                    length: NumberInt('255'),
                    dependsFrom: {
                      field: 'enabled',
                      value: 'true'
                    }
                  }
                ]
              }
            ],
            tabs: [
              'loginSocial'
            ]
          },
          {
            name: 'loyaltyProgramCode',
            alias: 'Código do Programa Loyalty',
            fieldtype: '918TX',
            required: false,
            search: false,
            grid: false,
            primary: false,
            order: NumberInt('22'),
            editmode: '919SL',
            insertmode: '919NE',
            length: NumberInt('50'),
            tabs: [
              'general'
            ]
          },
          {
            name: 'loyaltyProductCode',
            alias: 'Código do Produto Loyalty',
            fieldtype: '918TX',
            required: false,
            search: false,
            grid: false,
            primary: false,
            order: NumberInt('23'),
            editmode: '919SL',
            insertmode: '919NE',
            length: NumberInt('50'),
            tabs: [
              'general'
            ]
          },
          {
            name: 'loyaltyExternalEventCode',
            alias: 'Código do Evento Externo Loyalty',
            fieldtype: '918TX',
            required: false,
            search: false,
            grid: false,
            primary: false,
            order: NumberInt('24'),
            editmode: '919SL',
            insertmode: '919NE',
            length: NumberInt('50'),
            tabs: [
              'general'
            ]
          },
          {
            name: 'loyalty',
            alias: 'Dados Loyalty',
            fieldtype: '918OBJ',
            required: false,
            primary: false,
            order: NumberInt('25'),
            editmode: '919SL',
            insertmode: '919NE',
            subFields: [
              {
                name: 'organization',
                alias: 'Organização',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('1'),
                editmode: '919SL',
                insertmode: '919NE',
                length: NumberInt('100')
              },
              {
                name: 'accountPartner',
                alias: 'Parceiro de Conta',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('2'),
                editmode: '919SL',
                insertmode: '919NE',
                length: NumberInt('100')
              },
              {
                name: 'redemptionPartners',
                alias: 'Parceiros de Resgate',
                fieldtype: '918ARR_OBJ',
                required: false,
                order: NumberInt('3'),
                editmode: '919SL',
                insertmode: '919NE',
                subFields: [
                  {
                    name: 'partner',
                    alias: 'Parceiro',
                    fieldtype: '918TX',
                    required: false,
                    order: NumberInt('1'),
                    editmode: '919SL',
                    length: NumberInt('100')
                  }
                ]
              },
              {
                name: 'userExternalAuthentication',
                alias: 'Autenticação Externa do Usuário',
                fieldtype: '918CKB',
                required: false,
                order: NumberInt('4'),
                editmode: '919SL',
                insertmode: '919NE',
                defaultValue: false
              },
              {
                name: 'pointCostId',
                alias: 'ID Custo do Ponto',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('5'),
                editmode: '919SL',
                insertmode: '919NE',
                length: NumberInt('50')
              },
              {
                name: 'pointCost',
                alias: 'Custo do Ponto',
                fieldtype: '918NR',
                required: false,
                order: NumberInt('6'),
                editmode: '919SL',
                insertmode: '919NE'
              },
              {
                name: 'accountingConverterId',
                alias: 'ID Conversor Contábil',
                fieldtype: '918TX',
                required: false,
                order: NumberInt('7'),
                editmode: '919SL',
                insertmode: '919NE',
                length: NumberInt('50')
              }
            ],
            tabs: [
              'general'
            ]
          }
        ],
        preValidations: [],
        actions: [
          {
            type: 'UPDATE',
            sqlInstruction: {
              tableName: 'programs',
              tableJoins: [],
              fields: [
                {
                  name: 'code',
                  fieldtype: '918TX',
                  required: true,
                  primary: true
                },
                {
                  name: 'name',
                  fieldtype: '918TX',
                  required: true,
                  primary: false
                },
                {
                  name: 'active',
                  fieldtype: '918CKB',
                  required: false,
                  primary: false
                },
                {
                  name: 'websiteAlias',
                  fieldtype: '918TX',
                  required: true,
                  primary: false
                },
                {
                  name: 'regulament',
                  fieldtype: '918TA',
                  required: false,
                  primary: false
                },
                {
                  name: 'termMembership',
                  fieldtype: '918TA',
                  required: false,
                  primary: false
                },
                {
                  name: 'startDate',
                  fieldtype: '918DT',
                  required: false,
                  primary: false
                },
                {
                  name: 'endDate',
                  fieldtype: '918DT',
                  required: false,
                  primary: false
                },
                {
                  name: 'allowTargeting',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'enabled',
                      fieldtype: '918CKB',
                      required: false
                    }
                  ]
                },
                {
                  name: 'allowChallenges',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'enabled',
                      fieldtype: '918CKB',
                      required: false
                    }
                  ]
                },
                {
                  name: 'allowExternalRegistration',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'enabled',
                      fieldtype: '918CKB',
                      required: false
                    },
                    {
                      name: 'requirePreApprobation',
                      fieldtype: '918CKB',
                      required: false
                    }
                  ]
                },
                {
                  name: 'preLoggedRegistration',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'enabled',
                      fieldtype: '918CKB',
                      required: false
                    },
                    {
                      name: 'requirePreApprobation',
                      fieldtype: '918CKB',
                      required: false
                    }
                  ]
                },
                {
                  name: 'preRegistration',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'enabled',
                      fieldtype: '918CKB',
                      required: false
                    },
                    {
                      name: 'participantCreateAccessInfo',
                      fieldtype: '918CKB',
                      required: false
                    },
                    {
                      name: 'accessInfoCommunicationChannel',
                      fieldtype: '918OBJ',
                      required: false,
                      subFields: [
                        {
                          name: 'email',
                          fieldtype: '918CKB',
                          required: false
                        },
                        {
                          name: 'sms',
                          fieldtype: '918CKB',
                          required: false
                        }
                      ]
                    },
                    {
                      name: 'accessKeys',
                      fieldtype: '918ARR_OBJ',
                      required: false,
                      subFields: [
                        {
                          name: 'name',
                          fieldtype: '918TX',
                          required: false
                        },
                        {
                          name: 'label',
                          fieldtype: '918TX',
                          required: false
                        },
                        {
                          name: 'mask',
                          fieldtype: '918TX',
                          required: false
                        }
                      ]
                    }
                  ]
                },
                {
                  name: 'segmentations',
                  fieldtype: '918ARR_OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'categoryName',
                      fieldtype: '918TX',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'code',
                      fieldtype: '918TX',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'field',
                      fieldtype: '918TX',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'typeOfAssessment',
                      fieldtype: '918LKB',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'subcategories',
                      fieldtype: '918ARR_OBJ',
                      required: false,
                      primary: false,
                      subFields: [
                        {
                          name: 'code',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'name',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'order',
                          fieldtype: '918NR',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'benefits',
                          fieldtype: '918ARR_OBJ',
                          required: false,
                          primary: false,
                          subFields: [
                            {
                              name: 'type',
                              fieldtype: '918LKB',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'name',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'value',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'loyaltyMultiplierCount',
                              fieldtype: '918NR',
                              required: false,
                              primary: false
                            }
                          ]
                        },
                        {
                          name: 'rules',
                          fieldtype: '918ARR_OBJ',
                          required: false,
                          primary: false,
                          subFields: [
                            {
                              name: 'name',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'label',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'successLabel',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'failLabel',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'comparator',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'value',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'equivalentPercentage',
                              fieldtype: '918NR',
                              required: false,
                              primary: false
                            }
                          ]
                        }
                      ]
                    }
                  ]
                },
                {
                  name: 'challenges',
                  fieldtype: '918ARR_OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'code',
                      fieldtype: '918TX',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'name',
                      fieldtype: '918TX',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'description',
                      fieldtype: '918TA',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'mandatoryParticipate',
                      fieldtype: '918CKB',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'startDate',
                      fieldtype: '918DT',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'endDate',
                      fieldtype: '918DT',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'objectives',
                      fieldtype: '918ARR_OBJ',
                      required: false,
                      primary: false,
                      subFields: [
                        {
                          name: 'code',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'title',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'description',
                          fieldtype: '918TA',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'order',
                          fieldtype: '918NR',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'prize',
                          fieldtype: '918OBJ',
                          required: false,
                          primary: false,
                          subFields: [
                            {
                              name: 'type',
                              fieldtype: '918LKB',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'name',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'value',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            }
                          ]
                        },
                        {
                          name: 'requirements',
                          fieldtype: '918ARR_OBJ',
                          required: false,
                          primary: false,
                          subFields: [
                            {
                              name: 'field',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'comparator',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'value',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'equivalentPercentage',
                              fieldtype: '918NR',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'successLabel',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'failLabel',
                              fieldtype: '918TX',
                              required: false,
                              primary: false
                            },
                            {
                              name: 'label',
                              fieldtype: '918NR',
                              required: false,
                              primary: false
                            }
                          ]
                        }
                      ]
                    },
                    {
                      name: 'elegibilityCriterias',
                      fieldtype: '918ARR_OBJ',
                      required: false,
                      primary: false,
                      subFields: [
                        {
                          name: 'type',
                          fieldtype: '918LKB',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'field',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'comparator',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'value',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'labelValue',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        },
                        {
                          name: 'labelField',
                          fieldtype: '918TX',
                          required: false,
                          primary: false
                        }
                      ]
                    }
                  ]
                },
                {
                  name: 'registrationFields',
                  fieldtype: '918ARR_OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'type',
                      fieldtype: '918LKB',
                      required: false,
                      primary: false,
                      list: [
                        {
                          id: 'Customizado',
                          description: 'Customizado'
                        },
                        {
                          id: 'Propriedade',
                          description: 'Propriedade'
                        }
                      ]
                    },
                    {
                      name: 'label',
                      fieldtype: '918TX',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'name',
                      fieldtype: '918TX',
                      required: false,
                      primary: false
                    },
                    {
                      name: 'mask',
                      fieldtype: '918TX',
                      required: false,
                      primary: false
                    }
                  ]
                },
                {
                  name: 'sectionVisibility',
                  alias: 'Visibilidade das Seções',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  order: NumberInt('19'),
                  editmode: '919LE',
                  insertmode: '919LE',
                  subFields: [
                    {
                      name: 'campaignActive',
                      alias: 'Campanha Ativa',
                      fieldtype: '918CKB',
                      required: false,
                      order: NumberInt('1'),
                      value: true,
                      defaultValue: true,
                      list: [
                        {
                          id: true,
                          description: 'checked'
                        },
                        {
                          id: false,
                          description: 'unchecked'
                        }
                      ]
                    },
                    {
                      name: 'howToParticipate',
                      alias: 'Como Participar',
                      fieldtype: '918CKB',
                      required: false,
                      order: NumberInt('2'),
                      value: true,
                      defaultValue: true,
                      list: [
                        {
                          id: true,
                          description: 'checked'
                        },
                        {
                          id: false,
                          description: 'unchecked'
                        }
                      ]
                    },
                    {
                      name: 'regulation',
                      alias: 'Regulamento',
                      fieldtype: '918CKB',
                      required: false,
                      order: NumberInt('3'),
                      value: true,
                      defaultValue: true,
                      list: [
                        {
                          id: true,
                          description: 'checked'
                        },
                        {
                          id: false,
                          description: 'unchecked'
                        }
                      ]
                    },
                    {
                      name: 'pointsReport',
                      alias: 'Extrato de Pontos',
                      fieldtype: '918CKB',
                      required: false,
                      order: NumberInt('4'),
                      value: true,
                      defaultValue: true,
                      list: [
                        {
                          id: true,
                          description: 'checked'
                        },
                        {
                          id: false,
                          description: 'unchecked'
                        }
                      ]
                    },
                    {
                      name: 'ranking',
                      alias: 'Ranking',
                      fieldtype: '918CKB',
                      required: false,
                      order: NumberInt('5'),
                      value: true,
                      defaultValue: true,
                      list: [
                        {
                          id: true,
                          description: 'checked'
                        },
                        {
                          id: false,
                          description: 'unchecked'
                        }
                      ]
                    },
                    {
                      name: 'segmentation',
                      alias: 'Segmentação',
                      fieldtype: '918CKB',
                      required: false,
                      order: NumberInt('6'),
                      value: true,
                      defaultValue: true,
                      list: [
                        {
                          id: true,
                          description: 'checked'
                        },
                        {
                          id: false,
                          description: 'unchecked'
                        }
                      ]
                    }
                  ]
                },
                {
                  name: 'talkToUs',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'status',
                      fieldtype: '918CKB',
                      required: false
                    },
                    {
                      name: 'contactMail',
                      fieldtype: '918ARR_OBJ',
                      required: false,
                      subFields: [
                        {
                          name: 'email',
                          fieldtype: '918TX',
                          required: false
                        }
                      ]
                    },
                    {
                      name: 'sendMail',
                      fieldtype: '918CKB',
                      required: false
                    },
                    {
                      name: 'phoneContact',
                      fieldtype: '918TX',
                      required: false
                    }
                  ]
                },
                {
                  name: 'loginSocial',
                  fieldtype: '918OBJ',
                  required: false,
                  primary: false,
                  subFields: [
                    {
                      name: 'msal',
                      fieldtype: '918OBJ',
                      required: false,
                      subFields: [
                        {
                          name: 'enabled',
                          fieldtype: '918CKB',
                          required: false
                        },
                        {
                          name: 'clientId',
                          fieldtype: '918TX',
                          required: false
                        },
                        {
                          name: 'clientSecret',
                          fieldtype: '918TX',
                          required: false
                        },
                        {
                          name: 'tenantId',
                          fieldtype: '918TX',
                          required: false
                        },
                        {
                          name: 'redirectUri',
                          fieldtype: '918TX',
                          required: false
                        }
                      ]
                    }
                  ]
                }
              ]
            },
            fieldGroups: []
          }
        ],
        fieldGroups: [],
        tabs: [
          {
            code: 'general',
            labels: [
              {
                label: 'Geral',
                language: '916PT-BR'
              }
            ]
          },
          {
            code: 'segmentacao',
            labels: [
              {
                label: 'Segmentação',
                language: '916PT-BR'
              }
            ]
          },
          {
            code: 'challenge',
            labels: [
              {
                label: 'Desafios',
                language: '916PT-BR'
              }
            ]
          },
          {
            code: 'talkToUs',
            labels: [
              {
                label: 'Fale Conosco',
                language: '916PT-BR'
              }
            ]
          },
          {
            code: 'loginSocial',
            labels: [
              {
                label: 'Login Social',
                language: '916PT-BR'
              }
            ]
          }
        ],
        payload: {
          onError: {
            message: 'Erro ao atualizar programa',
            fields: []
          },
          onSuccess: {
            message: 'Programa atualizado com sucesso!',
            fields: []
          }
        }
      },
      {
        action: 'DELETE',
        labels: [
          {
            label: 'Excluir',
            language: '916PT-BR'
          }
        ],
        formFields: [
          {
            name: 'code',
            alias: 'Código',
            fieldtype: '918TX',
            hidden: true,
            required: true,
            primary: true,
            editmode: '919NE',
            insertmode: '919NE',
            list: [],
            tabs: [],
            filterSwitchCase: []
          }
        ],
        confirmationMessage: 'Tem certeza que deseja excluir este programa?',
        preValidations: [],
        actions: [
          {
            type: 'DELETE',
            sqlInstruction: {
              tableName: 'programs',
              tableJoins: [],
              fields: [
                {
                  name: 'code',
                  fieldtype: '918TX',
                  required: true,
                  primary: true,
                  list: [],
                  tabs: [],
                  filterSwitchCase: []
                }
              ]
            },
            fieldGroups: []
          }
        ],
        fieldGroups: [],
        tabs: [],
        payload: {
          onError: {
            message: 'Erro ao excluir programa',
            fields: []
          },
          onSuccess: {
            message: 'Programa excluído com sucesso!',
            fields: []
          }
        }
      }
    ]
  }