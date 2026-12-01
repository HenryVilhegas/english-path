# Conversas guiadas (modo "💬 Conversar"). Cada turno: o parceiro pergunta, você responde livre.
# need = o que a resposta deve ter: past, future, perfect, question, polite, cond, reason, opinion, number
T=[]
def C(cid, level, unit, title, setting, partner, turns, vocab):
    T.append({"id":cid,"level":level,"unit":unit,"title":title,"setting":setting,"partner":partner,"vocab":vocab,
      "turns":[{"q":q,"qpt":qpt,"hint":h,"need":n,"models":m} for q,qpt,h,n,m in turns]})

C("intro","A1","a1-1","Se apresentando","Primeiro dia num curso. Uma colega puxa conversa.","Maya",[
 ("Hi! I'm Maya. What's your name?","Oi! Sou a Maya. Qual é o seu nome?","Diga seu nome e cumprimente de volta.",[],["Hi Maya, I'm Henry. Nice to meet you!","Hey! My name's Henry. Nice to meet you too."]),
 ("Where are you from?","De onde você é?","Diga o país e, se quiser, a cidade.",[],["I'm from Brazil, from São Paulo.","I'm Brazilian. I live in Campinas."]),
 ("What do you do?","Com o que você trabalha?","Use 'I'm a/an...' ou 'I work in/as...'.",[],["I work in IT. I'm studying cybersecurity.","I'm a security analyst at a tech company."]),
 ("Cool! Why are you learning English?","Legal! Por que você está aprendendo inglês?","Dê um motivo com 'because' ou 'I want to...'.",["reason"],["Because I want to work for an international company.","I need English for my job, and I want to travel more."]),
],["Nice to meet you","I'm from...","I work in...","because"])
C("routine","A1","a1-5","Sua rotina","Um amigo americano quer saber como é seu dia.","Jake",[
 ("So, what time do you usually get up?","Então, que horas você costuma levantar?","Diga o horário com 'at'.",["number"],["I usually get up at six thirty.","Around seven, on weekdays."]),
 ("What do you do in the morning?","O que você faz de manhã?","Use presente simples: I take..., I have...",[],["I take a shower, have coffee and check my email.","I walk my dog and then I go to work."]),
 ("Do you work from home?","Você trabalha de casa?","Responda e explique um pouco.",[],["Yes, I work from home three days a week.","No, I go to the office every day. It takes about an hour."]),
 ("What do you do after work?","O que você faz depois do trabalho?","Fale de 2 atividades.",[],["I study English and play video games.","I usually go to the gym and cook dinner."]),
],["usually","I get up at...","work from home","after work"])
C("coffee","A2","us-food","Pedindo na cafeteria","Você está numa cafeteria em Nova York.","Barista",[
 ("Hi there! What can I get you?","Oi! O que vai ser?","Peça uma bebida com 'Can I get...?' ou 'I'd like...'.",["polite"],["Can I get a medium latte, please?","Hi! I'd like a large iced coffee, please."]),
 ("Sure. What kind of milk?","Claro. Que tipo de leite?","Escolha um leite (whole, oat, almond, skim).",[],["Oat milk, please.","Whole milk is fine, thanks."]),
 ("Anything else?","Mais alguma coisa?","Peça algo para comer ou diga que é só isso.",[],["Yes, a blueberry muffin, please.","No, that's it, thanks."]),
 ("For here or to go?","Para comer aqui ou levar?","Responda e pergunte sobre pagamento.",["question"],["To go, please. Can I pay by card?","For here. Do you have Wi-Fi?"]),
],["Can I get...?","to go","for here","that's it"])
C("weekend","A2","a2-1","Como foi o fim de semana","Segunda-feira, um colega pergunta do seu fim de semana.","Priya",[
 ("Hey! How was your weekend?","Oi! Como foi seu fim de semana?","Diga como foi (great, quiet, busy...).",["past"],["It was great, thanks! I went to the beach.","Pretty quiet. I stayed home and relaxed."]),
 ("Nice! What did you do?","Legal! O que você fez?","Conte 2 coisas no passado.",["past"],["I watched a movie and had dinner with my family.","I studied for my AWS exam and played soccer on Sunday."]),
 ("Did anything interesting happen?","Aconteceu algo interessante?","Conte um detalhe ou diga que não.",["past"],["Actually, yes. I ran into an old friend at the mall.","Not really. It was a normal weekend."]),
 ("Any plans for next weekend?","Planos para o próximo fim de semana?","Use futuro: going to / will / I'm + -ing.",["future"],["I'm going to visit my parents.","Not yet. I'll probably just rest."]),
],["It was...","I went to...","ran into","I'm going to..."])
C("directions","A2","a2-5","Pedindo informação na rua","Você está perdido em Chicago e para alguém na rua.","Local",[
 ("Hi, do you need help?","Oi, precisa de ajuda?","Agradeça e pergunte como chegar a um lugar.",["question","polite"],["Yes, please. How do I get to the train station?","Yes, thanks! Could you tell me where the museum is?"]),
 ("Sure. Go straight for two blocks and turn left. Got it?","Claro. Siga reto dois quarteirões e vire à esquerda. Entendeu?","Confirme repetindo a instrução.",[],["Two blocks and then left. Got it.","So, straight for two blocks and turn left, right?"]),
 ("Are you walking or taking a cab?","Você vai a pé ou de táxi?","Responda e pergunte quanto tempo leva.",["question"],["Walking. How long does it take?","I'm walking. Is it far?"]),
 ("About ten minutes. Have a good one!","Uns dez minutos. Tenha um bom dia!","Agradeça e se despeça.",[],["Thank you so much! You too!","Thanks a lot, have a nice day!"]),
],["How do I get to...?","Could you tell me...?","Got it","How long does it take?"])
C("restaurant","A2","a2-4","Problema no restaurante","Seu prato veio errado. O garçom chega.","Waiter",[
 ("How is everything?","Está tudo bem?","Explique educadamente que o prato veio errado.",["polite"],["Sorry, but I ordered the chicken, not the fish.","Actually, I think this isn't my order. I asked for a burger."]),
 ("Oh, I'm so sorry! Would you like me to bring the right one?","Ah, me desculpe! Quer que eu traga o certo?","Aceite e diga se tem pressa.",[],["Yes, please. I'm in a bit of a hurry.","Yes, that would be great, thanks."]),
 ("Can I get you anything while you wait?","Posso trazer algo enquanto espera?","Peça uma bebida ou recuse educadamente.",["polite"],["Could I get some water, please?","No, I'm fine, thank you."]),
 ("Here you go. Anything else?","Aqui está. Mais alguma coisa?","Peça a conta.",["polite"],["Just the check, please.","Could we get the check, please?"]),
],["I ordered...","Could I get...?","the check","I'm in a hurry"])
C("experience","B1","b1-1","Suas experiências","Um amigo estrangeiro quer te conhecer melhor.","Tom",[
 ("Have you ever been abroad?","Você já foi para o exterior?","Use present perfect: I've been / I've never been.",["perfect"],["Yes, I've been to Argentina and Chile.","No, I've never been abroad, but I'd love to go to Canada."]),
 ("What's the most interesting thing you've ever done?","Qual a coisa mais interessante que você já fez?","Use 'I've...' e dê um detalhe no passado.",["perfect"],["I've climbed a volcano in Chile. It was amazing.","I've taken a cybersecurity course with people from ten countries."]),
 ("How long have you lived in your city?","Há quanto tempo você mora na sua cidade?","Use 'for' (período) ou 'since' (ponto de início).",["perfect"],["I've lived here for ten years.","I've lived in Campinas since 2015."]),
 ("Is there anything you've always wanted to try?","Tem algo que você sempre quis experimentar?","Use 'I've always wanted to...'.",["perfect"],["I've always wanted to go skydiving.","I've always wanted to live in another country for a year."]),
],["I've been to...","I've never...","for / since","I've always wanted to..."])
C("opinion","B1","b1-5","Dando sua opinião","Um colega pergunta sua opinião sobre trabalho remoto.","Emily",[
 ("What do you think about working from home?","O que você acha de trabalhar de casa?","Dê sua opinião com 'I think' ou 'In my opinion'.",["opinion"],["I think it's great because I save time on commuting.","In my opinion, it depends on the job."]),
 ("But don't you feel isolated sometimes?","Mas você não se sente isolado às vezes?","Concorde em parte: 'I see your point, but...'.",["opinion"],["I see your point, but I talk to my team every day.","Sometimes, yes. That's why I go to the office twice a week."]),
 ("Do you think companies should let everyone work remotely?","Você acha que as empresas deveriam deixar todos trabalharem remoto?","Use 'should' e dê um motivo.",["opinion","reason"],["I think they should offer it, because people are more productive.","Not everyone, because some jobs need people on site."]),
 ("Fair enough. So what's your ideal setup?","Justo. Então qual seu modelo ideal?","Use 'I'd prefer' ou 'I'd rather'.",["cond"],["I'd prefer a hybrid model, three days at home.","I'd rather work from home and meet the team once a week."]),
],["I think...","I see your point, but...","It depends on...","I'd rather..."])
C("ifplans","B1","b1-2","E se...?","Planejando uma viagem com um amigo.","Sam",[
 ("What if it rains on the trip?","E se chover na viagem?","Use 'If it rains, we'll...'.",["cond","future"],["If it rains, we'll visit museums.","If it rains, we'll stay at the hotel and watch movies."]),
 ("What if the flight gets canceled?","E se o voo for cancelado?","Use condicional 1 com outro plano.",["cond","future"],["If the flight gets canceled, we'll take a bus.","If it's canceled, we'll ask for a refund and book another one."]),
 ("Should we rent a car?","Devemos alugar um carro?","Dê opinião com motivo, 'unless' ou 'as long as'.",["reason"],["Yes, as long as it's not too expensive.","I don't think so, unless we go outside the city."]),
 ("Okay. What should we do first when we get there?","Ok. O que fazemos primeiro quando chegarmos?","Sugira com 'Let's...' ou 'We should...'.",[],["Let's check in and grab something to eat.","We should drop our bags and walk around downtown."]),
],["If..., we'll...","unless","as long as","Let's..."])
C("doctor","B1","b1-3","No médico","Você está com dor de cabeça há dias e vai ao médico.","Doctor",[
 ("What brings you in today?","O que te traz aqui hoje?","Descreva o sintoma: I've had... for...",["perfect"],["I've had a headache for three days.","I've been feeling dizzy since Monday."]),
 ("Have you taken anything for it?","Tomou alguma coisa?","Responda com present perfect ou passado.",[],["I've taken some painkillers, but they didn't help.","No, I haven't taken anything yet."]),
 ("How many hours a day are you on the computer?","Quantas horas por dia você fica no computador?","Dê um número.",["number"],["About ten hours a day.","Probably eight or nine hours."]),
 ("You should take more breaks and get your eyes checked. Any questions?","Você deveria fazer mais pausas e examinar a vista. Alguma dúvida?","Faça uma pergunta ao médico.",["question"],["Should I stop using the computer for a few days?","How often should I take a break?"]),
],["I've had... for...","painkillers","get my eyes checked","How often should I...?"])
C("interview","B2","b2-5","Entrevista de emprego (segurança)","Entrevista para vaga de analista de segurança júnior numa empresa americana.","Interviewer",[
 ("Tell me a little about yourself.","Me fale um pouco sobre você.","Resumo profissional: área, tempo, foco atual.",[],["I've worked in IT for five years, and now I'm focusing on cyber defense.","I'm a security analyst with a background in networking and cloud."]),
 ("Why do you want to work in cybersecurity?","Por que você quer trabalhar com cibersegurança?","Dê motivo real com 'because'.",["reason"],["Because I enjoy investigating problems and protecting people's data.","I like it because every day is different and there's always something to learn."]),
 ("Can you describe a security incident you've dealt with?","Pode descrever um incidente de segurança que você tratou?","Conte no passado: o que aconteceu, o que você fez, o resultado.",["past"],["We had a phishing campaign last year. I analyzed the emails, blocked the domains and trained the users.","A user's account was compromised. I reset the credentials, checked the logs and enabled MFA."]),
 ("What would you do if you found malware on a server?","O que você faria se achasse malware num servidor?","Use condicional 2: I would...",["cond"],["I would isolate the server, collect evidence and notify the incident response team.","First, I'd disconnect it from the network, then I'd follow the incident response plan."]),
 ("Do you have any questions for us?","Você tem alguma pergunta para nós?","Faça uma pergunta sobre a equipe ou o trabalho.",["question"],["What does a typical day look like for this role?","How big is the security team, and what tools do you use?"]),
],["I've worked in...","I enjoy...","I would isolate...","What does a typical day look like?"])
C("standup","B2","b2-5","Daily standup","Reunião diária do time. É a sua vez de falar.","Team lead",[
 ("Morning! What did you work on yesterday?","Bom dia! No que você trabalhou ontem?","Conte no passado o que fez.",["past"],["Yesterday I finished the firewall rules review and fixed two alerts.","I worked on the SIEM dashboards and met with the network team."]),
 ("What are you working on today?","No que vai trabalhar hoje?","Use 'I'm going to' ou 'I'll'.",["future"],["Today I'm going to update the incident playbook.","I'll start testing the new EDR policies."]),
 ("Any blockers?","Algum impedimento?","Diga um bloqueio ou que não tem.",[],["Yes, I'm still waiting for access to the cloud console.","No blockers for now."]),
 ("Can you have the report ready by Friday?","Consegue entregar o relatório até sexta?","Responda com segurança ou negocie o prazo.",[],["Yes, I'll have it ready by Friday.","I'm swamped this week. Could we push it to Monday?"]),
],["Yesterday I...","Today I'm going to...","blocker","by Friday"])
C("incident","B2","b2-2","Call de incidente","Um alerta crítico disparou. Seu gerente liga.","Manager",[
 ("What's going on? I got an alert.","O que está acontecendo? Recebi um alerta.","Descreva o que aconteceu (voz passiva ajuda).",["past"],["A server was accessed from an unknown IP last night.","Several login attempts were detected on the VPN."]),
 ("Has any data been stolen?","Algum dado foi roubado?","Responda com present perfect / passiva.",["perfect"],["Not as far as we know. The connection was blocked by the firewall.","We haven't confirmed it yet. The logs are being analyzed."]),
 ("What have you done so far?","O que você fez até agora?","Liste ações com present perfect.",["perfect"],["I've isolated the server and reset the admin passwords.","We've blocked the IP and opened a ticket with the vendor."]),
 ("When will we know more?","Quando saberemos mais?","Dê um prazo e prometa atualizar.",["future"],["I'll send you an update in an hour.","We should have the full report by tomorrow morning. I'll keep you posted."]),
],["was detected","has been...","I've isolated...","I'll keep you posted"])
C("phone","B2","us-phone","Ligando para o suporte","Sua internet caiu e você liga para a operadora.","Agent",[
 ("Thanks for calling. How can I help you today?","Obrigado por ligar. Como posso ajudar?","Explique o problema e há quanto tempo.",["perfect"],["Hi, my internet has been down since yesterday.","My connection keeps dropping, and it's been like this for two days."]),
 ("Have you tried restarting your router?","Já tentou reiniciar o roteador?","Diga o que já tentou.",["perfect"],["Yes, I've already restarted it twice.","Yes, I've unplugged it and checked the cables."]),
 ("I see. I'll need to send a technician. Does tomorrow morning work?","Entendo. Vou precisar mandar um técnico. Amanhã de manhã funciona?","Aceite ou proponha outro horário.",[],["Tomorrow morning works. What time exactly?","I'm afraid I can't tomorrow. Would Thursday afternoon be possible?"]),
 ("Is there anything else I can help you with?","Posso ajudar em mais alguma coisa?","Peça um desconto ou encerre educadamente.",["polite"],["Could I get a discount for the days without service?","No, that's all. Thanks for your help."]),
],["has been down since","I've already...","Would Thursday be possible?","Could I get a discount?"])
C("regret","B2","b2-1","Olhando para trás","Conversa de bar sobre escolhas da vida.","Mia",[
 ("If you could go back ten years, what would you change?","Se pudesse voltar dez anos, o que mudaria?","Use 'I would have...' ou 'I'd...'.",["cond"],["I would have started studying English earlier.","I'd travel more and worry less."]),
 ("Do you regret anything about your career?","Você se arrepende de algo na carreira?","Use 'I wish I had...' ou 'I should have...'.",["cond"],["I wish I had moved to security sooner.","I should have asked for a raise two years ago."]),
 ("What would you do if money weren't a problem?","O que faria se dinheiro não fosse problema?","Condicional 2: If..., I would...",["cond"],["If money weren't a problem, I'd open my own security company.","I would travel around the world for a year."]),
 ("That sounds amazing. What's stopping you?","Parece incrível. O que te impede?","Explique com motivo.",["reason"],["Mostly money and time, but I'm working on it.","Fear, honestly. But I'm getting closer every year."]),
],["I would have...","I wish I had...","If..., I'd...","What's stopping you?"])
C("deadline","C1","c1-3","Negociando prazo com cliente","Um cliente quer o sistema no ar antes dos testes de segurança.","Client",[
 ("We need this live by Monday. Is that a problem?","Precisamos disso no ar até segunda. Algum problema?","Discorde com diplomacia (I'm afraid..., I'm not sure...).",["polite"],["I'm afraid that might be a bit tight. Security testing isn't finished yet.","I'm not sure that's realistic without the security review."]),
 ("Can't you just skip the testing this time?","Não dá para pular os testes desta vez?","Explique o risco sem soar rude.",["reason"],["I'd strongly advise against it, since a breach would cost far more than a short delay.","We could, but it would expose you to risks we haven't assessed yet."]),
 ("So what do you suggest?","Então o que você sugere?","Proponha alternativa: It might be worth...",[],["It might be worth launching in two phases, starting with the low-risk features.","Perhaps we could go live on Wednesday with the critical tests done."]),
 ("Fine. Can you put that in writing?","Tudo bem. Pode colocar isso por escrito?","Confirme e diga quando envia.",["future"],["Of course. I'll send you a proposal by the end of the day.","Absolutely, you'll have it in your inbox this afternoon."]),
],["I'm afraid...","I'd strongly advise against...","It might be worth...","I'll send you..."])
C("feedback","C1","c1-4","Dando feedback difícil","Um colega entregou um relatório fraco. Você precisa falar com ele.","Mark",[
 ("Hey, did you get a chance to read my report?","Oi, você conseguiu ler meu relatório?","Comece positivo e prepare a crítica.",[],["I did, thanks. There's some good stuff in there, but I have a few concerns.","Yes. The structure is clear, but the analysis needs more work."]),
 ("Oh. What's the issue?","Ah. Qual é o problema?","Use frase clivada: What I noticed was..., The thing is...",[],["What I noticed was that the conclusions aren't backed by data.","The thing is, the risks aren't prioritized."]),
 ("I was short on time, to be honest.","Eu estava sem tempo, para ser sincero.","Mostre empatia e proponha ajuda.",[],["I get that. Why don't we go over it together tomorrow?","I understand. Would it help if I shared a template?"]),
 ("Okay, that would help. Thanks for being straight with me.","Ok, ajudaria. Obrigado por ser direto comigo.","Encerre de forma positiva.",[],["Anytime. I think it'll be a strong report.","No problem. You're almost there."]),
],["I have a few concerns","What I noticed was...","The thing is...","Why don't we...?"])
C("networking","C1","phr-idioms","Evento de networking","Num evento de tecnologia, alguém puxa papo com você.","Jordan",[
 ("So, what brings you to this event?","Então, o que te traz a este evento?","Explique seu interesse com naturalidade.",[],["I'm trying to get more into cloud security, so I wanted to meet people in the field.","Mostly the talks on threat hunting. I'm on the fence about specializing in it."]),
 ("Nice. How did you get into security?","Legal. Como você entrou em segurança?","Conte sua trajetória no passado.",["past"],["I started in help desk, got curious about attacks, and took it from there.","Kind of by accident. I fixed a breach at my old job and got hooked."]),
 ("What's the hardest part of your job?","Qual a parte mais difícil do seu trabalho?","Dê opinião com nuance.",["opinion"],["Honestly, it's convincing people that security isn't just a cost.","Keeping up with new threats. It never stops."]),
 ("We should keep in touch. Are you on LinkedIn?","Devíamos manter contato. Você está no LinkedIn?","Aceite e combine o próximo passo.",[],["Absolutely. I'll send you a request tonight.","Sure, let me find you. Let's grab coffee sometime."]),
],["What brings you...?","got into","on the fence","keep in touch"])
