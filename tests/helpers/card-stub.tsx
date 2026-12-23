// Stands for an async Server Component in the test of what draws it: shows the props it was
// given, and keeps the ones that cannot be written (a promise) for the test to compare.
export const received: Record<string, Record<string, unknown>> = {};

export const cardStub = (name: string) =>
  function CardStub(props: Record<string, unknown>) {
    received[name] = props;
    return <div data-testid={name}>{JSON.stringify(props)}</div>;
  };
