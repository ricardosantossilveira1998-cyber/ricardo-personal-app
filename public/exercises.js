// Biblioteca de exercícios por grupo muscular. O personal também pode digitar um exercício próprio.
export const EXERCISES = {
  "Peito": ["Supino reto com barra", "Supino reto com halteres", "Supino inclinado com barra", "Supino inclinado com halteres", "Supino declinado", "Supino na máquina", "Crucifixo com halteres", "Crucifixo inclinado", "Crossover polia alta", "Crossover polia baixa", "Peck deck (voador)", "Flexão de braço", "Paralelas (mergulho)"],
  "Costas": ["Puxada frontal aberta", "Puxada frontal supinada", "Puxada com triângulo", "Barra fixa", "Remada curvada com barra", "Remada unilateral com halter (serrote)", "Remada baixa no triângulo", "Remada cavalinho", "Remada na máquina", "Pulldown com corda", "Levantamento terra", "Pullover na polia", "Hiperextensão lombar"],
  "Ombros": ["Desenvolvimento com halteres", "Desenvolvimento com barra", "Desenvolvimento na máquina", "Arnold press", "Elevação lateral com halteres", "Elevação lateral na polia", "Elevação frontal", "Crucifixo inverso", "Face pull", "Remada alta", "Encolhimento com halteres"],
  "Bíceps": ["Rosca direta com barra", "Rosca direta barra W", "Rosca alternada com halteres", "Rosca martelo", "Rosca Scott", "Rosca concentrada", "Rosca na polia", "Rosca inclinada"],
  "Tríceps": ["Tríceps na polia (barra)", "Tríceps corda", "Tríceps testa", "Tríceps francês", "Tríceps coice", "Tríceps banco", "Supino fechado"],
  "Quadríceps": ["Agachamento livre", "Agachamento no Smith", "Agachamento frontal", "Agachamento búlgaro", "Leg press 45°", "Hack machine", "Cadeira extensora", "Afundo (passada)", "Avanço com halteres", "Agachamento sumô", "Step-up no banco"],
  "Posterior de coxa": ["Mesa flexora", "Cadeira flexora", "Flexora em pé", "Stiff com barra", "Stiff com halteres", "Levantamento terra romeno", "Good morning", "Flexão nórdica"],
  "Glúteos": ["Elevação pélvica (hip thrust)", "Glúteo na polia (coice)", "Glúteo 4 apoios", "Abdução na máquina", "Abdução com elástico", "Ponte de glúteo", "Agachamento sumô com halter"],
  "Panturrilha": ["Panturrilha em pé", "Panturrilha sentado", "Panturrilha no leg press", "Panturrilha unilateral"],
  "Abdômen / Core": ["Abdominal supra", "Abdominal infra", "Prancha frontal", "Prancha lateral", "Abdominal na polia", "Elevação de pernas", "Abdominal bicicleta", "Roda abdominal", "Pallof press", "Dead bug"],
  "Cardio / Funcional": ["Esteira", "Bicicleta ergométrica", "Elíptico", "Escada (simulador)", "Remo ergômetro", "Corda (pular)", "Burpee", "Kettlebell swing", "Polichinelo", "Mountain climber", "Agachamento com salto"],
};

export const GROUPS = Object.keys(EXERCISES);

export function groupOf(name) {
  for (const g of GROUPS) if (EXERCISES[g].includes(name)) return g;
  return "";
}
