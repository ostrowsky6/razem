import { BackHeader, Card, Screen, Text } from '@/ui';

const docs = [
  { title: 'Regulamin programu', body: '[TREŚĆ REGULAMINU DO UZUPEŁNIENIA: kto może przystąpić, jak naliczane są punkty, jak rejestrować gwarancje.]' },
  { title: 'Polityka prywatności', body: '[TREŚĆ POLITYKI PRYWATNOŚCI DO UZUPEŁNIENIA: jakie dane zbieramy, w jakim celu, jak długo je przechowujemy, prawa użytkownika.]' },
];

export default function LegalScreen() {
  return (
    <Screen edges={['top', 'bottom']}>
      <BackHeader title="Regulamin i prywatność" />
      {docs.map((d) => (
        <Card key={d.title}>
          <Text variant="h3" accessibilityRole="header">{d.title}</Text>
          <Text color="ink2">{d.body}</Text>
        </Card>
      ))}
    </Screen>
  );
}
